#!/usr/bin/env bash
# Deterministic check of Scrum docs written by any model (free OmniRoute models can hallucinate).
# No tokens used. Checks docs/STATUS.md, docs/sprints/S*.md and briefs against docs/SCRUM-PLAN.md.
#   bash scripts/validate-plan.sh                 # check the working tree
#   bash scripts/validate-plan.sh --diff master   # also: the branch may only change docs/STATUS.md + docs/sprints/**
# Exit 0 = OK, 1 = problems (listed one per line).
set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 1
python3 - "$@" <<'PY'
import os, re, subprocess, sys
args = sys.argv[1:]; errs = []; warn = []
plan = open("docs/SCRUM-PLAN.md", encoding="utf-8").read()
P = {}  # id -> (pts, sprint)
for m in re.finditer(r"^\| (E\d+-S\d{2}) \| .*? \| (\d+) \| S(\d+) \| ", plan, re.M):
    P[m.group(1)] = (int(m.group(2)), int(m.group(3)))
if not P: print("validate: could not read stories from docs/SCRUM-PLAN.md"); sys.exit(1)
ID = re.compile(r"\bE\d+-S\d{2}\b")

def check_ids(text, where):
    for i in sorted(set(ID.findall(text))):
        if i not in P: errs.append(f"{where}: story id {i} does not exist in SCRUM-PLAN (invented?)")

def guardrails(text, where):
    for n, line in enumerate(text.splitlines(), 1):
        if re.search(r"(contact form|pricing|price list|testimonial|booking tool)", line, re.I) and not re.search(r"\b(no|not|never|without|don't|avoid)\b", line, re.I):
            errs.append(f"{where}:{n}: guardrail — mentions forms/prices/testimonials as a feature: {line.strip()[:90]}")

def paths(text, where):
    for p in set(re.findall(r"`((?:docs|design|agents-setup|scripts)/[^`\s]+)`", text)):
        if "<" in p or "*" in p: continue
        if not os.path.exists(p.rstrip("/").split("#")[0]):
            errs.append(f"{where}: references {p}, which does not exist")

# STATUS.md
st_path = "docs/STATUS.md"
if os.path.exists(st_path):
    st = open(st_path, encoding="utf-8").read(); lines = st.splitlines()
    if len(lines) > 80: errs.append(f"STATUS.md has {len(lines)} lines (max 80)")
    check_ids(st, "STATUS.md"); guardrails(st, "STATUS.md")
    m = re.search(r"sprint:\s*S(\d+)", st, re.I); cur = int(m.group(1)) if m else None
    rows = re.findall(r"^\| (E\d+-S\d{2}) \| (\d+) \| ([\w-]+) \| (\w+) \|", st, re.M)
    if not rows: errs.append("STATUS.md: no board rows found (| Story | Pts | Owner | Status | …)")
    for sid, pts, owner, status in rows:
        if sid in P and int(pts) != P[sid][0]: errs.append(f"STATUS.md: {sid} has {pts} pts, plan says {P[sid][0]}")
        if status.lower() not in {"todo", "doing", "review", "done", "blocked"}: errs.append(f"STATUS.md: {sid} has unknown status '{status}'")
        if not os.path.exists(f".claude/agents/{owner}.md") and not os.path.exists(f"agents-setup/agents/{owner}.md"):
            errs.append(f"STATUS.md: {sid} owner '{owner}' is not a real agent")
    board = {r[0] for r in rows}
    if cur:
        planned = {k for k, v in P.items() if v[1] == cur}
        missing = planned - board
        if missing: warn.append(f"STATUS.md: sprint S{cur} stories not on the board: {', '.join(sorted(missing))} (ok only if moved on purpose)")
        tot = sum(P[s][0] for s in board if s in P)
        if tot > 21: errs.append(f"STATUS.md: board has {tot} pts (max ~18 per sprint)")
    # briefs for every non-done story on the board
    for sid, pts, owner, status in rows:
        if status.lower() == "done": continue
        b = f"docs/sprints/briefs/{sid}.md"
        if not os.path.exists(b): errs.append(f"{b} is missing"); continue
        t = open(b, encoding="utf-8").read(); bl = t.splitlines()
        if len(bl) > 45: errs.append(f"{b}: {len(bl)} lines (max 40)")
        if sid not in (bl[0] if bl else ""): errs.append(f"{b}: first line should name {sid}")
        if not re.search(r"acceptance", t, re.I): errs.append(f"{b}: no acceptance criteria")
        if not re.search(r"\bUX\b", t): errs.append(f"{b}: no UX block")
        if not re.search(r"laws?:", t, re.I): warn.append(f"{b}: UX block names no laws")
        tasks = [int(x) for x in re.findall(rf"\b{re.escape(sid)}-T(\d+)\b", t)]
        uniq = sorted(set(tasks))
        if not uniq: errs.append(f"{b}: no tasks {sid}-T1…")
        elif uniq != list(range(1, len(uniq) + 1)): errs.append(f"{b}: task numbers not 1..n: {uniq}")
        other = [x for x in re.findall(r"\bE\d+-S\d{2}-T\d+\b", t) if not x.startswith(sid)]
        if other: errs.append(f"{b}: tasks of other stories listed: {', '.join(sorted(set(other)))}")
        check_ids(t, b); guardrails(t, b); paths(t, b)
for f in sorted(os.listdir("docs/sprints")) if os.path.isdir("docs/sprints") else []:
    if re.match(r"S\d+(-report)?\.md$", f):
        t = open(f"docs/sprints/{f}", encoding="utf-8").read(); check_ids(t, f"sprints/{f}"); guardrails(t, f"sprints/{f}")

if "--diff" in args:
    base = args[args.index("--diff") + 1]
    out = subprocess.run(["git", "diff", "--name-only", f"{base}...HEAD"], capture_output=True, text=True).stdout.split()
    out += subprocess.run(["git", "status", "--porcelain"], capture_output=True, text=True).stdout and [] or []
    bad = [f for f in out if not (f == "docs/STATUS.md" or f.startswith("docs/sprints/"))]
    if bad: errs.append("planning branch changed files outside docs/STATUS.md and docs/sprints/: " + ", ".join(bad))

for w in warn: print("warn:", w)
for e in errs: print("ERROR:", e)
print("validate: OK" if not errs else f"validate: {len(errs)} problem(s)")
sys.exit(1 if errs else 0)
PY
