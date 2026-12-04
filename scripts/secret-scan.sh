#!/usr/bin/env bash
# Scan what is about to be committed for secrets and personal data (PII). Used by .githooks/pre-commit.
#   bash scripts/secret-scan.sh            # staged changes
#   bash scripts/secret-scan.sh --all      # every tracked file (one-off audit)
# Uses gitleaks too when it is installed (brew install gitleaks). Exit 1 = blocked.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 1
MODE=${1:-staged}
python3 - "$MODE" <<'PY'
import re, subprocess, sys
mode = sys.argv[1]
BAD_FILE = re.compile(r"(^|/)(\.env(\.(?!example$)[\w.-]+)?|\.dev\.vars|[\w.-]*\.(pem|key|p12|pfx|jks|keystore)|id_(rsa|ed25519|ecdsa)|credentials[\w.-]*\.json|server\.env|token-log\.csv|autopilot\.log)$", re.I)
SECRETS = [
 ("AWS key", r"AKIA[0-9A-Z]{16}"), ("GitHub token", r"(ghp|gho|ghs|ghu)_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}"),
 ("Anthropic key", r"sk-ant-[A-Za-z0-9_-]{20,}"), ("OpenAI-style key", r"\bsk-(proj-)?[A-Za-z0-9_-]{32,}"),
 ("Slack token", r"xox[abposr]-[A-Za-z0-9-]{10,}"), ("Google API key", r"AIza[0-9A-Za-z_-]{35}"),
 ("Stripe live key", r"[sr]k_live_[0-9A-Za-z]{20,}"), ("OmniRoute key", r"oma_(live|test)_[A-Za-z0-9]{16,}"),
 ("Private key", r"-----BEGIN [A-Z ]*PRIVATE KEY-----"), ("JWT", r"eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}"),
 ("Cloudflare/API token assignment", r"""(?i)(api[_-]?key|api[_-]?token|secret|password|passwd|auth[_-]?token|access[_-]?token|cloudflare_api_token)\s*[:=]\s*['"][A-Za-z0-9_\-./+=]{16,}['"]"""),
]
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})")
EMAIL_OK = re.compile(r"(^|\.)(example\.(com|org|net)|ropesric\.com|anthropic\.com|users\.noreply\.github\.com|github\.com|localhost|test)$", re.I)
ALLOWED_ADDRESSES = {"ropesric@gmail.com"}  # the studio's public contact address
PHONE = re.compile(r"(?<![\d.])(\+?1[ .-]?)?\(?\b[2-9]\d{2}\)?[ .-]\d{3}[ .-]\d{4}\b")
PHONE_OK = re.compile(r"555[ .-]?01\d\d")
CARD = re.compile(r"(?<![\d.])(?:\d{4}[ -]){3}\d{1,7}(?![\d.])|(?<![\d.\w])\d{15,16}(?![\d.\w])")
def luhn(n):
    d=[int(c) for c in n if c.isdigit()]
    if not 13<=len(d)<=19: return False
    s=0
    for i,x in enumerate(reversed(d)):
        if i%2: x*=2; x-= 9 if x>9 else 0
        s+=x
    return s%10==0

def run(*a): return subprocess.run(a, capture_output=True, text=True).stdout
if mode == "--all":
    files = run("git","ls-files").split("\n"); added = {}
    for f in files:
        if not f: continue
        try: added[f] = open(f, encoding="utf-8", errors="ignore").read().splitlines()
        except Exception: pass
else:
    files = run("git","diff","--cached","--name-only","--diff-filter=ACMR").split("\n")
    added = {}; cur = None
    for line in run("git","diff","--cached","-U0","--no-color").splitlines():
        if line.startswith("+++ b/"): cur = line[6:]; added.setdefault(cur, [])
        elif line.startswith("+") and not line.startswith("+++") and cur: added[cur].append(line[1:])
errs = []
for f in files:
    if f and BAD_FILE.search(f): errs.append(f"{f}: this kind of file must never be committed (secrets / local metrics)")
SKIP = re.compile(r"(^|/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock)$|\.(png|jpe?g|gif|webp|avif|glb|gltf|ktx2|woff2?|ttf|ico|pdf|zip)$|^design/boards/|^scripts/secret-scan\.sh$|^agents-setup/hooks/guard-secrets\.py$")
for f, lines in added.items():
    if SKIP.search(f): continue
    for n, l in enumerate(lines, 1):
        for name, rx in SECRETS:
            if re.search(rx, l): errs.append(f"{f}: possible {name} (line {n} of the added text)"); break
        for m in EMAIL.finditer(l):
            if not EMAIL_OK.search(m.group(1)) and m.group(0).lower() not in ALLOWED_ADDRESSES: errs.append(f"{f}: personal email address? ({m.group(0)[:3]}…@{m.group(1)}) — use name@example.com")
        for m in PHONE.finditer(l):
            if not PHONE_OK.search(m.group(0)) and not re.search(r"\d{4}-\d{2}-\d{2}", m.group(0)):
                errs.append(f"{f}: phone number? (line {n} of the added text) — use 555-0100 to 555-0199"); break
        for m in CARD.finditer(l):
            if luhn(m.group(0)): errs.append(f"{f}: possible payment card number (line {n} of the added text)")
for e in dict.fromkeys(errs): print("✖", e)
if errs: print("secret-scan: blocked. Remove the data (and rotate any real key), then commit again."); sys.exit(1)
print("secret-scan: OK")
PY
rc=$?
if [ $rc -eq 0 ] && command -v gitleaks >/dev/null; then
  if [ "$MODE" = "--all" ]; then gitleaks detect --no-banner --redact -q || rc=1; else gitleaks protect --staged --no-banner --redact -q || rc=1; fi
fi
exit $rc
