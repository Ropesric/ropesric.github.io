#!/usr/bin/env bash
# Print the current sprint and its story board (from the local docs/STATUS.md).
cd "$(git rev-parse --show-toplevel)" || exit 1
[ -f docs/STATUS.md ] || { echo "no docs/STATUS.md yet (kickoff not run)"; exit 0; }
grep -E "^(Current|Sprint goal|Points)" docs/STATUS.md
grep -E "^\| (Story|---|E[0-9])" docs/STATUS.md
