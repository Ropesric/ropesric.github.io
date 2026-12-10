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
for s in typecheck lint build test; do  # build before test: some unit tests read dist/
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
  newdeps=$(python3 - "$BASE" <<'PY'
import json, subprocess, sys
def deps(ref):
    try: j = json.loads(subprocess.run(["git", "show", f"{ref}:package.json"], capture_output=True, text=True, check=True).stdout)
    except Exception: return set()
    return set(j.get("dependencies", {})) | set(j.get("devDependencies", {}))
try: head = json.load(open("package.json")); now = set(head.get("dependencies", {})) | set(head.get("devDependencies", {}))
except Exception: now = set()
print("\n".join(sorted(now - deps(sys.argv[1]))))
PY
)
  for d in $newdeps; do
    # npm aliases ("x": "npm:real@1.2.3") are checked against the real package name.
    spec=$(node -p "const p=require('./package.json');(p.dependencies||{})['$d']||(p.devDependencies||{})['$d']||''" 2>/dev/null)
    case "$spec" in npm:*) t=${spec#npm:}; real=${t%@*}; [ -z "$real" ] && real=$t ;; *) real=$d ;; esac
    if npm view "$real" name >/dev/null 2>&1; then echo "INFO  new dependency: $d${real:+ ($real)}"
    else echo "FAIL  dependency '$d' doesn't exist on npm (hallucinated package?)"; FAIL=1; fi
  done
  echo "$added" | grep -qE 'TODO|lorem ipsum|FIXME' && echo "WARN  TODO/FIXME/lorem added"
rm -f "$TMP"
[ $FAIL -eq 0 ] && echo "GATE: PASS" || echo "GATE: FAIL"
exit $FAIL
