#!/usr/bin/env bash
# Watch the agents work live from a second terminal while autopilot runs.
#   bash scripts/watch.sh
cd "$(git rev-parse --show-toplevel)" || exit 1
mkdir -p docs/metrics; touch docs/metrics/live.log
bash scripts/board.sh; echo "──── live agent feed (Ctrl+C to stop watching; autopilot keeps running) ────"
tail -n 40 -f docs/metrics/live.log
