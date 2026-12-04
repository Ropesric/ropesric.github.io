#!/usr/bin/env bash
# Zero-token quality gate for work written by cheap models. Real results, not model claims.
#   bash scripts/verify-gate.sh E0-S01          # fast: checks + Playwright on 2 key projects
#   GATE_FULL=1 bash scripts/verify-gate.sh E0-S01   # full Playwright matrix (what CI runs)
# Prints a report (PASS/FAIL per check + the tail of each failure). Exit 1 if anything failed.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 1
ID=${1:-}; BASE=${BASE_BRANCH:-v2}; FAIL=0; TMP=$(mktemp)
PM=pnpm; [ -f pnpm-lock.yaml ] || { [ -f package-lock.json ] && PM="npm run"; }; command -v pnpm >/dev/null || PM="npm run"
has_script() { [ -f package.json ] && node -e "process.exit((require('./package.json').scripts||{})['$1']?0:1)" 2>/dev/null; }
check() { local name=$1; shift
  if "$@" >"$TMP" 2>&1; then echo "PASS  $name"; else echo "FAIL  $name"; tail -40 "$TMP" | sed 's/^/      /'; FAIL=1; fi; }

echo "# Gate report ${ID:-} ($(date '+%F %T')) — branch $(git branch --show-current), base $BASE"
check "secret + PII scan" bash scripts/secret-scan.sh --all
[ -f docs/STATUS.md ] && check "scrum docs valid" bash scripts/validate-plan.sh
for s in typecheck lint test build; do
  if has_script "$s"; then check "$s" $PM $s; else echo "SKIP  $s (no '$s' script yet)"; fi
done
if ls playwright.config.* >/dev/null 2>&1; then
  if [ "${GATE_FULL:-0}" = "1" ]; then check "playwright (full matrix)" npx playwright test --reporter=line
  else check "playwright (chromium 1440 day + 390 night)" npx playwright test --project=chromium-1440-day --project=chromium-390-night --reporter=line; fi
else echo "SKIP  playwright (not installed yet — story E0-S04-T2)"; fi

# Anti-cheat: cheap models sometimes make tests pass by weakening them.
if git rev-parse --verify -q "$BASE" >/dev/null; then
  added=$(git diff "$BASE"...HEAD -U0 -- . ':(exclude)tests/templates' | grep -E '^\+' | grep -vE '^\+\+\+')
  echo "$added" | grep -qE '\b(test|describe|it)\.only\(' && { echo "FAIL  .only() added to tests"; FAIL=1; }
  echo "$added" | grep -E '\b(test|describe|it)\.skip\(' | grep -viqE 'not built yet|once per|run on|runs on' && { echo "FAIL  tests skipped without a valid reason"; FAIL=1; }
  echo "$added" | grep -qE 'expect\((true|1)\)\.toBe\((true|1)\)|expect\(true\)' && { echo "FAIL  hollow assertion (expect(true)…)"; FAIL=1; }
  echo "$added" | grep -qE '@ts-nocheck|eslint-disable($|[^-])' && echo "WARN  @ts-nocheck / file-wide eslint-disable added"
  git diff --name-status "$BASE"...HEAD | grep -E '^D\s+tests/' | grep -v templates && { echo "FAIL  test files deleted"; FAIL=1; }
  if git diff --name-only "$BASE"...HEAD | grep -q '__screenshots__/'; then
    [ -n "$ID" ] && grep -qiE 'design changed|update (visual )?baselines' "docs/sprints/briefs/$ID.md" 2>/dev/null \
      || { echo "FAIL  visual baselines changed but the brief doesn't say the design changed"; FAIL=1; }
  fi
  if git diff --name-only "$BASE"...HEAD | grep -qE '^src/' && ! git diff --name-only "$BASE"...HEAD | grep -qE '^tests/|\.test\.ts$|\.spec\.ts$'; then
    echo "FAIL  product code changed but no tests were added or changed"; FAIL=1; fi
  if [ -n "$ID" ]; then
    bad=$(git log --format=%s "$BASE"..HEAD | grep -vE "$ID-T[0-9]+|^chore\(scrum\)|^docs\(status\)" | head -3)
    [ -n "$bad" ] && echo "WARN  commits without a $ID task id: $bad"
  fi
fi
  # New dependencies: must exist on npm (hallucinated package names are common); listed for the Claude reviewer.
  if git diff "$BASE"...HEAD -- package.json >/dev/null 2>&1; then
    newdeps=$(git diff "$BASE"...HEAD -U0 -- package.json | grep -E '^\+\s+"[@a-z0-9][^"]*":\s*"[~^0-9*]' | sed -E 's/^\+\s+"([^"]+)".*/\1/' | grep -vE '^(name|version|type|private)$')
    for d in $newdeps; do
      if npm view "$d" version >/dev/null 2>&1; then echo "INFO  new dependency: $d (check it's needed)"
      else echo "FAIL  dependency '$d' doesn't exist on npm (hallucinated package?)"; FAIL=1; fi
    done
  fi
  echo "$added" | grep -qE 'TODO|lorem ipsum|FIXME' && echo "WARN  TODO/FIXME/lorem added"
rm -f "$TMP"
[ $FAIL -eq 0 ] && echo "GATE: PASS" || echo "GATE: FAIL"
exit $FAIL
