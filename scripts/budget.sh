#!/usr/bin/env bash
# Prints the latest plan usage seen by the status line: "5h=23 wk=41 ctx=34 cost=0.42".
# Used by /ship-story before starting a story. Exit 3 = over budget (5h>=80 or wk>=85).
# Worker lane (OmniRoute): Claude Pro limits do not apply — never block the build on them.
if [ "${ROPESRIC_LANE:-}" = "omni" ]; then echo "worker lane (OmniRoute): Claude Pro budget not applicable — OK"; exit 0; fi
f=$(ls -t "${TMPDIR:-/tmp}"/ropesric-sl-*.json 2>/dev/null | head -1)
[ -z "$f" ] && { echo "no snapshot yet (status line not installed or no reply yet)"; exit 0; }
# Snapshots are written by the terminal status line only (not the VS Code extension); ignore stale ones.
age=$(( $(date +%s) - $(stat -f %m "$f" 2>/dev/null || stat -c %Y "$f") ))
[ "$age" -gt 1800 ] && { echo "budget unknown: last snapshot is $((age / 60)) min old (status line not running here) — check usage yourself"; exit 0; }
five=$(jq -r '.five // ""' "$f"); wk=$(jq -r '.week // ""' "$f")
echo "5h=${five:-?} wk=${wk:-?} ctx=$(jq -r .ctx "$f") cost=$(jq -r .cost "$f")"
{ [ -n "$five" ] && [ "$five" -ge 80 ]; } || { [ -n "$wk" ] && [ "$wk" -ge 85 ]; } && exit 3
exit 0
