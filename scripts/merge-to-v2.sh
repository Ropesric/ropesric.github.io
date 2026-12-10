#!/usr/bin/env bash
# The ONLY way work reaches v2 (agents and autopilot both use it). Never touches master.
#   bash scripts/merge-to-v2.sh E0-S01
# 1) zero-token gate (scripts/verify-gate.sh)  2) Claude Pro verdict (/verify-story), cached per commit
# 3) push the branch to origin, open a PR into v2, wait for CI, merge with "Rebase and merge" (never merge commits)  4) journal
# Exit 0 merged · 1 gate/brain said FIX (see .git/fix-input.txt) · 2 error · 4 branch had no commits · 5 Claude Pro review unavailable (limit)
set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 2
G=$(git rev-parse --git-dir)  # per-worktree git dir (".git" is a file inside a worktree)
ID=${1:?usage: merge-to-v2.sh <STORY-ID or scrum branch>}; BASE=v2
BR=$(git branch --show-current)
case "$BR" in story/*|scrum/*|fix/*) ;; *) echo "merge-to-v2: run this on a story/, scrum/ or fix/ branch (now on '$BR')"; exit 2 ;; esac
[ -n "$(git status --porcelain)" ] && { echo "merge-to-v2: commit your changes first"; exit 2; }
git fetch -q origin "$BASE" 2>/dev/null && git rebase -q "origin/$BASE" 2>/dev/null || git rebase -q "$BASE" || { git rebase --abort 2>/dev/null; echo "merge-to-v2: rebase on $BASE has conflicts — resolve, then rerun"; bash scripts/journal.sh merge "$ID" CONFLICT; exit 2; }
if [ "$(git rev-list --count "$BASE"..HEAD 2>/dev/null)" = "0" ]; then git switch -q "$BASE"; git branch -q -D "$BR" 2>/dev/null; echo "merge-to-v2: $BR has no commits — nothing to merge"; exit 4; fi
case "$BR" in story/*|fix/*)
  if ! git log --format=%s "$BASE"..HEAD | grep -E "$ID-T[0-9]+" >/dev/null; then
    echo "merge-to-v2: $BR has no task commits for $ID (nothing was built) — not merging"; bash scripts/journal.sh merge "$ID" NO_TASKS; exit 4; fi ;; esac
SHA=$(git rev-parse HEAD); V=$G/verdicts; mkdir -p "$V"

# 1) gate (cached per commit)
if [ ! -f "$V/gate-$SHA" ]; then
  # Local-first (default): the gate runs the FULL Playwright matrix on this machine; CLOUD_CI=1 restores the fast gate + waiting for GitHub CI.
  [ "${CLOUD_CI:-0}" = 1 ] || export GATE_FULL=1
  if bash scripts/verify-gate.sh "$ID" > $G/gate-report.txt 2>&1; then touch "$V/gate-$SHA"; bash scripts/journal.sh gate "$ID" PASS
  else
    cp $G/gate-report.txt $G/fix-input.txt
    sig=$(grep -E '^FAIL' $G/gate-report.txt | cut -c1-60 | tr '\n' '|'); bash scripts/journal.sh gate "$ID" FAIL "$sig"
    grep -E '^FAIL' $G/gate-report.txt; echo "merge-to-v2: GATE FAIL — fix the items in $G/fix-input.txt, commit, rerun"; exit 1
  fi
fi

# 2) Claude Pro verdict (scrum branches: script validation is enough)
case "$BR" in scrum/*) : ;; *)
if [ ! -f "$V/pass-$SHA" ]; then
  out=$(env -u ANTHROPIC_BASE_URL -u ANTHROPIC_AUTH_TOKEN -u ANTHROPIC_MODEL -u ANTHROPIC_DEFAULT_OPUS_MODEL -u ANTHROPIC_DEFAULT_SONNET_MODEL \
        -u ANTHROPIC_DEFAULT_HAIKU_MODEL -u CLAUDE_CODE_SUBAGENT_MODEL -u ROPESRIC_LANE \
        claude -p "/verify-story $ID" --permission-mode dontAsk --permission-prompts none \
        --allowedTools "Read" "Grep" "Glob" "Bash(git diff *)" "Bash(git log *)" "Bash(git show *)" --output-format json 2>/dev/null)
  rev=$(echo "$out" | jq -r '.result // ""' 2>/dev/null)
  mkdir -p docs/metrics/reviews; printf '# Claude review %s (%s) @ %s\n\n%s\n' "$ID" "$(date '+%F %T')" "${SHA:0:8}" "$rev" > "docs/metrics/reviews/$ID.md"
  if echo "$rev" | grep -q "^VERDICT: PASS" && ! echo "$rev" | grep -q "^VERDICT: FIX"; then touch "$V/pass-$SHA"; bash scripts/journal.sh brain "$ID" PASS
  elif [ -z "$rev" ] || echo "$rev" | grep -qiE "usage limit|rate limit|limit reached"; then bash scripts/journal.sh brain "$ID" UNAVAILABLE; echo "merge-to-v2: Claude Pro review unavailable (limit?) — try later"; exit 5
  else
    printf 'Must-fix findings from the Claude reviewer:\n%s\n' "$rev" > $G/fix-input.txt
    bash scripts/journal.sh brain "$ID" FIX "$(echo "$rev" | grep -c '^FIX') findings"
    echo "$rev"; echo "merge-to-v2: Claude says FIX — fix the items in $G/fix-input.txt, commit, rerun"; exit 1
  fi
fi ;; esac

# 3) every branch goes to origin and through a GitHub PR into v2, merged with "Rebase and merge" only
command -v gh >/dev/null && gh auth status >/dev/null 2>&1 || { echo "merge-to-v2: needs gh (brew install gh && gh auth login)"; exit 2; }
git push -q --force-with-lease -u origin "$BR" 2>/dev/null || { echo "merge-to-v2: push of $BR to origin failed"; bash scripts/journal.sh merge "$ID" PUSH_FAIL; exit 2; }
if ! gh pr view "$BR" --json state -q .state 2>/dev/null | grep -q OPEN; then
  issue=$(echo "$ID" | grep -qE '^E[0-9]+-S[0-9]{2}$' && gh issue list --search "$ID in:title" --json number -q '.[0].number' 2>/dev/null)
  gh pr create --base "$BASE" --head "$BR" --title "$ID $(git log -1 --format=%s | cut -d' ' -f3-)" \
    --body "$( [ -n "$issue" ] && echo "Refs #$issue"; echo; echo '### Tasks (one commit each, rebased onto v2)'; git log --reverse --format='- [x] %s' "origin/$BASE"..HEAD
               echo; [ -f "docs/metrics/reviews/$ID.md" ] && cat "docs/metrics/reviews/$ID.md"
               echo; echo "Gate: PASS · Merge method: **Rebase and merge** into \`$BASE\` (never master)."; echo; echo '🤖 Generated with [Claude Code](https://claude.com/claude-code)')" >/dev/null \
    || { echo "merge-to-v2: PR create failed"; bash scripts/journal.sh merge "$ID" PR_FAIL; exit 2; }
fi
url=$(gh pr view "$BR" --json url -q .url); echo "merge-to-v2: PR $url"; bash scripts/journal.sh pr "$ID" OPEN "$url"
# Wait for CI on the PR head (REST API). No checks at all → treat as "no CI yet".
head=$(git rev-parse HEAD); ci=timeout
if [ "${CLOUD_CI:-0}" != 1 ]; then ci=local; else
for i in $(seq 1 90); do
  runs=$(gh api "repos/{owner}/{repo}/commits/$head/check-runs" --jq '[.check_runs[] | {n:.name, s:.status, c:(.conclusion // "")}]' 2>/dev/null || echo '[]')
  stat=$(gh api "repos/{owner}/{repo}/commits/$head/status" --jq '{state:.state, n:.total_count}' 2>/dev/null || echo '{"state":"","n":0}')
  total=$(( $(echo "$runs" | jq length) + $(echo "$stat" | jq .n) ))
  if [ "$total" -eq 0 ]; then [ "$i" -ge 3 ] && { ci=none; break; }; sleep 10; continue; fi
  bad=$(echo "$runs" | jq -r '.[] | select(.c|test("failure|cancelled|timed_out|action_required|startup_failure")) | .n')
  [ "$(echo "$stat" | jq -r .state)" = "failure" ] || [ "$(echo "$stat" | jq -r .state)" = "error" ] && bad="$bad commit-status"
  [ -n "$bad" ] && { ci=red; break; }
  pending=$(echo "$runs" | jq '[.[] | select(.s != "completed")] | length')
  [ "$pending" -eq 0 ] && [ "$(echo "$stat" | jq -r .state)" != "pending" -o "$(echo "$stat" | jq .n)" -eq 0 ] && { ci=green; break; }
  sleep 20
done
fi
case "$ci" in
  local) echo "merge-to-v2: full matrix passed locally — not waiting for cloud CI (CLOUD_CI=1 to wait)" ;;
  none)  echo "merge-to-v2: no CI checks on this PR yet — merging" ;;
  green) echo "merge-to-v2: CI green" ;;
  red)   echo "CI failed on $url: $bad" > $G/fix-input.txt; bash scripts/journal.sh merge "$ID" CI_RED "$bad"
         echo "merge-to-v2: CI red on $url ($bad) — fix, commit, rerun"; exit 1 ;;
  *)     echo "merge-to-v2: CI still running after 30 min — rerun later"; exit 2 ;;
esac
if gh pr merge "$BR" --rebase --delete-branch >/dev/null 2>&1; then
  git switch -q "$BASE" 2>/dev/null; git pull -q --ff-only origin "$BASE" 2>/dev/null; git branch -q -D "$BR" 2>/dev/null
  rm -f $G/fix-input.txt; bash scripts/journal.sh merge "$ID" MERGED "rebase-merged $url"
  echo "merge-to-v2: rebase-merged into $BASE ($url)"; exit 0
fi
bash scripts/journal.sh merge "$ID" MERGE_FAIL "$url"
echo "merge-to-v2: GitHub refused the rebase merge (branch rules or conflicts) — see $url"; exit 2
