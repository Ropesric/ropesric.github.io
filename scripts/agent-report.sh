#!/usr/bin/env bash
# What the agents actually did, per story: attempts, gate/brain results, repeated failures, stuck stories.
#   bash scripts/agent-report.sh          # all stories
#   bash scripts/agent-report.sh E0-S01   # one story, full timeline
cd "$(git rev-parse --show-toplevel)" || exit 1
F=docs/metrics/agent-runs.jsonl; [ -f "$F" ] || { echo "no agent runs logged yet"; exit 0; }
python3 - "$F" "${1:-}" <<'PY'
import json, sys, collections
rows=[json.loads(l) for l in open(sys.argv[1]) if l.strip()]; one=sys.argv[2]
if one:
    for r in rows:
        if r["story"]==one: print(f'{r["ts"]}  {r["event"]:<12} {r["result"]:<10} {r["model"]:<28} {r["head"]:<8} {r["detail"]}')
    sys.exit()
by=collections.defaultdict(list)
for r in rows: by[r["story"] or "(planning)"].append(r)
print(f'{"STORY":<12}{"RUNS":>5}{"GATE✗":>7}{"FIX":>5}{"ESC":>5}  LAST')
for s,rs in sorted(by.items()):
    g=sum(1 for r in rs if r["event"]=="gate" and r["result"]=="FAIL"); f=sum(1 for r in rs if r["event"]=="fix")
    e=sum(1 for r in rs if r["event"]=="escalate"); last=rs[-1]
    flag="  ⚠ STUCK" if last["result"] in ("STUCK","NEEDS_HUMAN","BLOCKED") else ""
    print(f'{s:<12}{len(rs):>5}{g:>7}{f:>5}{e:>5}  {last["event"]} {last["result"]} {last["ts"]}{flag}')
PY
