#!/usr/bin/env bash
# Monitoring report.
#   scripts/track.sh            → every story: tasks committed, last commit, tokens used
#   scripts/track.sh E3-S01     → that story's commits (one per task) + its sessions/tokens
#   scripts/track.sh tokens     → token totals per day and per story
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
LOG=docs/metrics/token-log.csv; [ -f "$LOG" ] || echo "date_utc,session_id,end_reason,branch,story,models,api_calls,input,output,cache_write,cache_read,total_tokens,subagent_tokens,cost_est_usd,five_hour_pct,seven_day_pct,commits" > "$LOG"
if [ "${1:-}" = "tokens" ]; then
  python3 - "$LOG" <<'PY'
import csv,sys,collections
rows=list(csv.DictReader(open(sys.argv[1])))
d=collections.Counter(); s=collections.Counter(); n=collections.Counter()
for r in rows:
    t=int(r["total_tokens"] or 0); d[r["date_utc"][:10]]+=t; s[r["story"] or "(none)"]+=t; n[r["story"] or "(none)"]+=1
print("By day:");   [print(f"  {k}  {v:>12,}") for k,v in sorted(d.items())]
print("By story:"); [print(f"  {k:<10} {v:>12,}  ({n[k]} sessions)") for k,v in sorted(s.items())]
lane=collections.Counter()
for r in rows:
    m=r["models"].lower(); l="claude (Pro)" if any(x in m for x in ("claude","sonnet","haiku","opus","fable")) else "omniroute"
    lane[l]+=int(r["total_tokens"] or 0)
print("By lane:");  [print(f"  {k:<13} {v:>12,}") for k,v in sorted(lane.items())]
print(f"All sessions: {len(rows)}  total tokens: {sum(d.values()):,}")
PY
  exit 0
fi
if [ -n "${1:-}" ]; then
  echo "Commits for $1 (one per task):"
  git log --all --reverse --format='  %h %ad %s' --date=short --grep="$1-T" || true
  echo "Sessions:"; grep ",$1," "$LOG" | awk -F, '{printf "  %s %s  %s tokens  5h=%s%% wk=%s%%\n",$1,$2,$12,$15,$16}' || echo "  none yet"
  exit 0
fi
printf '%-8s %-6s %-9s %-12s %s\n' STORY TASKS LAST TOKENS SUBJECT
for s in $(git log --all --format=%s | grep -oE 'E[0-9]+-S[0-9]+' | sort -u); do
  n=$(git log --all --format=%s --grep="$s-T" | grep -oE "$s-T[0-9]+" | sort -u | wc -l | tr -d ' ')
  last=$(git log --all -1 --format='%h|%s' --grep="$s-T")
  tok=$(awk -F, -v s="$s" '$5==s{t+=$12} END{print t+0}' "$LOG")
  printf '%-8s %-6s %-9s %-12s %s\n' "$s" "$n" "${last%%|*}" "$tok" "${last#*|}"
done
