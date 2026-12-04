#!/usr/bin/env bash
# Append one objective record of agent work to docs/metrics/agent-runs.jsonl (local, git-ignored).
#   bash scripts/journal.sh <event> <story> <result> [detail]
# Written by scripts (not by models), so it can't be hallucinated.
cd "$(git rev-parse --show-toplevel)" 2>/dev/null || exit 0
mkdir -p docs/metrics
python3 - "$@" <<'PY'
import json, subprocess, sys, time, os
a = sys.argv[1:] + ["", "", "", ""]
def git(*x):
    try: return subprocess.run(["git", *x], capture_output=True, text=True, timeout=5).stdout.strip()
    except Exception: return ""
rec = {"ts": time.strftime("%Y-%m-%d %H:%M:%S"), "event": a[0], "story": a[1], "result": a[2], "detail": a[3][:300],
       "branch": git("rev-parse", "--abbrev-ref", "HEAD"), "head": git("rev-parse", "--short", "HEAD"),
       "model": os.environ.get("ROPESRIC_MODEL", ""), "lane": os.environ.get("ROPESRIC_LANE_NAME", "")}
open("docs/metrics/agent-runs.jsonl", "a").write(json.dumps(rec) + "\n")
PY
