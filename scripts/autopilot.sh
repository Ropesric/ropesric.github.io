#!/usr/bin/env bash
# Ropesric autopilot — the build runs on free/cheap OmniRoute models; Claude Pro only gives the verdict.
#
#   caffeinate -i bash scripts/autopilot.sh            # up to 4 steps
#   MAX_STEPS=20 caffeinate -i bash scripts/autopilot.sh
#
# Each step (fresh session, no memory between steps):
#   1. worker lane (OmniRoute) runs /autopilot-step: builds the next story on story/<ID>-… from v2,
#      or reports that planning is needed (then /autopilot-plan, validated by script).
#   2. scripts/merge-to-v2.sh: zero-token gate → Claude Pro /verify-story (read-only) → push branch → PR into v2 → CI → Rebase and merge.
#   3. FAIL/FIX → findings go back to the worker lane (/fix-failures). Same failure twice → stronger model
#      (OMNI_STRONG_MODEL), then stop and tell you. Every run is journaled (scripts/agent-report.sh).
# master is never touched: you merge v2 → master yourself (ROPESRIC_RELEASE=1 to push it).
set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 1
BASE=v2; MAX_STEPS=${MAX_STEPS:-4}; FIX_ROUNDS=${FIX_ROUNDS:-3}
LIMIT_WAIT_MIN=${LIMIT_WAIT_MIN:-30}; LIMIT_WAIT_MAX_H=${LIMIT_WAIT_MAX_H:-6}
LOG=docs/metrics/autopilot.log; mkdir -p docs/metrics
for c in claude jq git; do command -v $c >/dev/null || { echo "Missing: $c"; exit 1; }; done
[ -f "${OMNI_ENV:-$HOME/.config/ropesric/omni.env}" ] && . "${OMNI_ENV:-$HOME/.config/ropesric/omni.env}"
bash scripts/omni.sh --check >/dev/null 2>&1 || { echo "OmniRoute not reachable — the build runs only on free models. Fix: bash scripts/omni.sh --check"; exit 1; }

say()    { echo "$(date '+%F %T') $*" | tee -a "$LOG"; }
notify() { say "$*"; command -v osascript >/dev/null && osascript -e "display notification \"$*\" with title \"Ropesric autopilot\"" 2>/dev/null; }
jr()     { ROPESRIC_MODEL="${CUR_MODEL:-$OMNI_MODEL}" ROPESRIC_LANE_NAME=worker bash scripts/journal.sh "$@"; }
sync_base() { git switch -q "$BASE" && { git ls-remote --exit-code --heads origin "$BASE" >/dev/null 2>&1 && git pull -q --ff-only origin "$BASE" || true; }; }
limit_hit() { echo "$1" | grep -qiE "hit your (session|weekly)? ?limit|usage limit|rate limit"; }
sig()    { grep -E '^(FAIL|FIX)' .git/fix-input.txt 2>/dev/null | cut -c1-70 | sort | shasum | cut -c1-12; }

WORK_PERM=(--permission-mode acceptEdits --permission-prompts none --allowedTools "Bash(pnpm *)" "Bash(npm *)" "Bash(npx playwright *)" "Bash(npx astro *)" "Bash(node *)" "Bash(git switch *)" "Bash(git checkout -b *)" "Bash(git add *)" "Bash(git commit *)" "Bash(git status *)" "Bash(git log *)" "Bash(git diff *)" "Bash(git fetch *)" "Bash(git show *)" "Bash(mkdir *)" "Bash(mv *)" "Bash(cp *)" "Bash(ls *)" "Bash(bash scripts/*)")

work() {  # $1 prompt, $2 optional model override → live feed + docs/metrics/live.log; prints result text.
          # Watchdog: if no agent activity for IDLE_MIN minutes (model hung / provider stuck), stop the step.
  CUR_MODEL=${2:-$OMNI_MODEL}; rm -f .git/last-result.txt
  echo "──── $(date '+%H:%M:%S') $1 (model ${CUR_MODEL}) ────" | tee -a docs/metrics/live.log >&2
  ( OMNI_MODEL_OVERRIDE="${2:-}" bash scripts/omni.sh -p "$1" "${WORK_PERM[@]}" --output-format stream-json --verbose 2>>"$LOG" \
      | python3 scripts/live-view.py --result .git/last-result.txt | tee -a docs/metrics/live.log >&2 ) &
  local pid=$! idle mt
  while kill -0 "$pid" 2>/dev/null; do
    sleep 20
    mt=$(stat -f %m docs/metrics/live.log 2>/dev/null || stat -c %Y docs/metrics/live.log)
    idle=$(( $(date +%s) - mt ))
    if [ "$idle" -gt $(( ${IDLE_MIN:-8} * 60 )) ]; then
      echo "$(date '+%F %T') ⚠ no agent activity for ${IDLE_MIN:-8} min (model ${CUR_MODEL} stuck?) — stopping this step" | tee -a "$LOG" docs/metrics/live.log >&2
      pkill -P "$pid" 2>/dev/null; kill "$pid" 2>/dev/null; jr step "" STALLED "$1"; break
    fi
  done
  wait "$pid" 2>/dev/null
  cat .git/last-result.txt 2>/dev/null
}

run_plan() {  # planning on the worker lane, validated by script; one retry with the errors
  local res st br try
  for try in 1 2; do
    res=$(work "/autopilot-plan"); st=$(echo "$res" | grep -oE 'AUTOPILOT: .*' | tail -1)
    if echo "$st" | grep -qE 'DONE|NEEDS_HUMAN'; then echo "$st"; return; fi
    if echo "$st" | grep -q PLANNED && bash scripts/validate-plan.sh --diff "$BASE" > .git/plan-check.txt 2>&1; then
      jr plan "" PASS "$st"; rm -f .git/fix-input.txt; echo "$st"; return; fi
    jr plan "" FAIL "try $try"; say "plan rejected by validate-plan.sh (try $try)"
    { echo "Your previous plan was rejected by scripts/validate-plan.sh:"; cat .git/plan-check.txt 2>/dev/null; } > .git/fix-input.txt
    br=$(git branch --show-current); git reset -q --hard; sync_base
    case "$br" in scrum/*|story/*) git branch -D "$br" >/dev/null 2>&1 ;; esac
  done
  echo "AUTOPILOT: NEEDS_HUMAN plan failed validation twice (see .git/fix-input.txt)"
}

ship() {  # gate → Claude verdict → merge; fixes loop back to the worker lane with stuck detection
  local id=$1 round=0 prev="" s model="" before rc stalls=0
  while :; do
    bash scripts/merge-to-v2.sh "$id" >>"$LOG" 2>&1; rc=$?
    [ $rc -eq 0 ] && { say "✔ $id merged into $BASE"; return 0; }
    [ $rc -eq 4 ] && { say "$id branch had no commits — nothing merged (story stays open)"; jr ship "$id" EMPTY; return 0; }
    if [ $rc -eq 5 ]; then say "Claude Pro limit — the verdict waits ${LIMIT_WAIT_MIN} min (work is safe on its branch)"; sleep $((LIMIT_WAIT_MIN*60)); continue; fi
    [ $rc -eq 2 ] && { notify "merge-to-v2 error on $id (see $LOG)"; jr ship "$id" ERROR; return 2; }
    s=$(sig)
    if [ -n "$prev" ] && [ "$s" = "$prev" ]; then
      if [ -z "$model" ] && [ -n "${OMNI_STRONG_MODEL:-}" ]; then model=$OMNI_STRONG_MODEL; jr escalate "$id" "$model" "same failure twice"; say "same failure twice on $id → escalating to $model"
      else jr ship "$id" STUCK "same failure repeats"; notify "$id is stuck on the same failure — needs you (.git/fix-input.txt, docs/metrics/reviews/$id.md)"; return 3; fi
    fi
    [ "$round" -ge "$FIX_ROUNDS" ] && { jr ship "$id" STUCK "fix rounds used up"; notify "$id still failing after $FIX_ROUNDS fix rounds — needs you"; return 3; }
    prev=$s; round=$((round+1)); before=$(git rev-parse HEAD)
    say "fix round $round for $id ${model:+(model $model)}"
    work "/fix-failures $id" "$model" >/dev/null
    if [ -n "$(git status --porcelain)" ]; then git add -A && git commit -qm "fix(qa): $id-T9$round autopilot fix round $round" || true; fi
    if [ "$(git rev-parse HEAD)" = "$before" ]; then
      stalls=$((stalls+1)); jr fix "$id" NOCHANGE "round $round"
      [ $stalls -ge 2 ] && { jr ship "$id" STUCK "worker made no changes twice"; notify "$id: the worker model made no changes twice — needs you"; return 3; }
    else jr fix "$id" DONE "round $round"; fi
  done
}

say "=== autopilot start (worker: ${OMNI_MODEL}, strong: ${OMNI_STRONG_MODEL:-none}, max $MAX_STEPS steps)"
[ "$OMNI_MODEL" = "auto" ] && say "⚠ OMNI_MODEL=auto lets OmniRoute pick any free model (it picked weak ones before and burned tokens). Prefer a coding model or a coding-only combo."
bash scripts/board.sh | tee -a docs/metrics/live.log
cur=$(git branch --show-current)
[ "$cur" = "master" ] && { git switch -q "$BASE" || exit 1; cur=$BASE; }
case "$cur" in story/*) id=$(echo "$cur" | grep -oE 'E[0-9]+-S[0-9]{2}'); say "finishing $cur first"; ship "$id" || exit $? ;;
               scrum/*) if [ "$(git rev-list --count "$BASE".."$cur" 2>/dev/null)" != "0" ]; then say "merging leftover $cur first"; bash scripts/merge-to-v2.sh scrum >>"$LOG" 2>&1 || { notify "leftover $cur couldn't be merged (see $LOG)"; exit 2; }
                        else git switch -q "$BASE"; git branch -D "$cur" >/dev/null 2>&1; fi ;; esac
[ -n "$(git status --porcelain)" ] && { notify "Working tree not clean — commit or stash first"; exit 1; }
sync_base || exit 1
fails=0; step=0
while [ "$step" -lt "$MAX_STEPS" ]; do
  res=$(work "/autopilot-step")
  if limit_hit "$res"; then say "provider limit — waiting ${LIMIT_WAIT_MIN} min"; sleep $((LIMIT_WAIT_MIN*60)); continue; fi
  step=$((step+1)); status=$(echo "$res" | grep -oE 'AUTOPILOT: .*' | tail -1 | sed 's/AUTOPILOT: //')
  id=$(echo "$status" | grep -oE 'E[0-9]+-S[0-9]{2}' | head -1)
  say "step $step: ${status:-NO STATUS}"; jr step "$id" "${status%% *}" "$status"
  [ "$(git branch --show-current)" = "master" ] && { notify "A step switched to master — stopping"; exit 2; }
  case "$status" in
    SHIPPED*) fails=0; ship "$id" || exit $?; bash scripts/board.sh | tee -a docs/metrics/live.log ;;
    NEEDS_KICKOFF*|SPRINT_DONE*)
      fails=0; pst=$(run_plan | tail -1); say "planning: ${pst:-NO STATUS}"
      case "$pst" in
        *PLANNED*)     git switch -q "$BASE" 2>/dev/null; say "plan saved locally (docs/ is not in git)" ;;
        *DONE*)        notify "All sprints done 🎉 — merge v2 → master when ready"; exit 0 ;;
        *)             notify "Needs you: ${pst#*AUTOPILOT: }"; exit 3 ;;
      esac ;;
    BLOCKED*)      notify "Blocked: ${status#BLOCKED } (branch kept)"; exit 2 ;;
    NEEDS_HUMAN*)  notify "Needs you: ${status#NEEDS_HUMAN }"; exit 3 ;;
    DONE*)         notify "All sprints done 🎉 — merge v2 → master when ready"; exit 0 ;;
    *) fails=$((fails+1)); jr step "$id" NOSTATUS "$(echo "$res" | tail -2 | tr '\n' ' ' | cut -c1-200)"
       say "no status line from the worker"
       [ "$fails" -ge 2 ] && { notify "worker gave no usable result twice — needs you (bash scripts/agent-report.sh)"; exit 2; } ;;
  esac
done
notify "Finished $step steps — all merged into v2. Report: bash scripts/agent-report.sh"
