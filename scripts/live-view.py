#!/usr/bin/env python3
"""Turn Claude Code stream-json into a readable live feed of what each agent is doing.

  ... claude -p ... --output-format stream-json --verbose | python3 scripts/live-view.py --result .git/last-result.txt

Shows: which dev agent was dispatched, every file it reads/edits, every command it runs (tests, git),
its short notes, and the final status. Writes the final result text to --result for the autopilot.
"""
import json, os, sys, time

result_path = sys.argv[sys.argv.index("--result") + 1] if "--result" in sys.argv else None
C = {"lead": "\033[1;37m", "frontend-site-dev": "\033[36m", "frontend-city-dev": "\033[35m", "backend-dev": "\033[32m",
     "devops": "\033[33m", "qa-tester": "\033[31m", "security-reviewer": "\033[95m", "product-owner": "\033[34m",
     "scrum-master": "\033[93m"}
R = "\033[0m"; DIM = "\033[2m"
agents = {}          # tool_use_id of an Agent call -> subagent name
color = sys.stdout.isatty() or os.environ.get("FORCE_COLOR") == "1"

def who(parent):
    if not parent: return "lead"
    if parent.startswith("forked-command-"): return parent.split("forked-command-", 1)[1] or "skill"
    return agents.get(parent, "agent")

def out(name, msg):
    t = time.strftime("%H:%M:%S")
    tag = f"[{name}]"
    if color: tag = f"{C.get(name, '')}{tag}{R}"; t = f"{DIM}{t}{R}"
    print(f"{t} {tag} {msg}", flush=True)

def short(s, n=110):
    s = " ".join(str(s).split()); return s if len(s) <= n else s[: n - 1] + "…"

def tool_line(name, inp):
    if name in ("Read", "Edit", "Write", "MultiEdit", "NotebookEdit"):
        verb = {"Read": "reads", "Edit": "edits", "Write": "writes", "MultiEdit": "edits", "NotebookEdit": "edits"}[name]
        return f"{verb} {inp.get('file_path') or inp.get('notebook_path', '')}"
    if name == "Bash":
        return f"$ {short(inp.get('command', ''), 120)}"
    if name in ("Grep", "Glob"):
        return f"searches {short(inp.get('pattern', ''), 60)}"
    if name == "Skill":
        return f"uses skill /{inp.get('skill', '')} {short(inp.get('args', ''), 40)}"
    return f"{name} {short(json.dumps(inp), 80)}"

for raw in sys.stdin:
    raw = raw.strip()
    if not raw: continue
    try: ev = json.loads(raw)
    except ValueError: continue
    t = ev.get("type"); parent = ev.get("parent_tool_use_id")
    if t == "system" and ev.get("subtype") == "init":
        out("lead", f"session started · model {ev.get('model', '?')}")
    elif t == "assistant":
        for b in (ev.get("message") or {}).get("content", []) or []:
            if b.get("type") == "tool_use":
                inp = b.get("input") or {}
                if b.get("name") in ("Agent", "Task"):
                    sub = inp.get("subagent_type") or "agent"; agents[b.get("id")] = sub
                    out(who(parent), f"▶ dispatches {sub}: {short(inp.get('description') or inp.get('prompt', ''), 90)}")
                else:
                    out(who(parent), tool_line(b.get("name"), inp))
            elif b.get("type") == "text" and b.get("text", "").strip():
                first = b["text"].strip().splitlines()[0]
                out(who(parent), f"💬 {short(first, 130)}")
    elif t == "user":
        for b in (ev.get("message") or {}).get("content", []) or []:
            if isinstance(b, dict) and b.get("type") == "tool_result" and b.get("tool_use_id") in agents:
                out(agents[b["tool_use_id"]], "✔ finished")
    elif t == "result":
        res = ev.get("result") or ""
        if result_path:
            with open(result_path, "w") as f: f.write(res)
        last = [l for l in res.strip().splitlines() if l.strip()][-1:] or [""]
        out("lead", f"■ done in {int((ev.get('duration_ms') or 0)/1000)}s · {short(last[0], 100)}")
