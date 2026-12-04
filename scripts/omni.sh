#!/usr/bin/env bash
# Run Claude Code on OmniRoute models (your free/cheap providers) instead of your Claude Pro plan.
#   bash scripts/omni.sh                         # interactive session on the OmniRoute lane
#   bash scripts/omni.sh -p "/sprint-report"     # one-shot
# Config lives OUTSIDE the repo: env vars, or ~/.config/ropesric/omni.env (chmod 600):
#   OMNIROUTE_URL=http://127.0.0.1:20128     # root URL, no /v1 (Claude Code appends /v1/messages)
#   OMNI_MODEL=<OmniRoute model or combo id> # e.g. a combo you made in the dashboard, or glm/glm-5.2
#   OMNI_FAST_MODEL=<cheaper id>             # optional, used where agents say model: haiku
# API key: OMNIROUTE_API_KEY env, or macOS Keychain item "omniroute-api-key":
#   security add-generic-password -s omniroute-api-key -a "$USER" -w     (paste the key when asked)
set -euo pipefail
CFG=${OMNI_ENV:-$HOME/.config/ropesric/omni.env}; [ -f "$CFG" ] && . "$CFG"
URL=${OMNIROUTE_URL:-http://127.0.0.1:20128}; URL=${URL%/}; URL=${URL%/v1}
KEY=${OMNIROUTE_API_KEY:-$(security find-generic-password -s omniroute-api-key -w 2>/dev/null || true)}
[ -z "$KEY" ] && { echo "omni: no API key. Run: security add-generic-password -s omniroute-api-key -a \"\$USER\" -w" >&2; exit 1; }
[ -n "${OMNI_MODEL_OVERRIDE:-}" ] && OMNI_MODEL=$OMNI_MODEL_OVERRIDE
[ -z "${OMNI_MODEL:-}" ] && { echo "omni: set OMNI_MODEL in $CFG (an OmniRoute model or combo id)" >&2; exit 1; }
KEY=$(printf '%s' "$KEY" | tr -d '[:space:]')
code=$(printf 'Authorization: Bearer %s\n' "$KEY" | curl -s -m 4 -o /dev/null -w '%{http_code}' -H @- "$URL/v1/models" || true)
case "$code" in
  200) ;;
  401|403) echo "omni: OmniRoute is running but rejected the API key (HTTP $code). Create a new key in the dashboard (API Keys) and re-save it:" >&2
           echo "      security add-generic-password -U -s omniroute-api-key -a \"\$USER\" -w" >&2; exit 2 ;;
  000|"")  echo "omni: OmniRoute not reachable at $URL (cd ~/Work/omniroute && docker compose up -d)" >&2; exit 2 ;;
  *)       echo "omni: OmniRoute answered HTTP $code at $URL/v1/models" >&2; exit 2 ;;
esac
[ "${1:-}" = "--check" ] && { echo "omni: OK ($OMNI_MODEL via $URL)"; exit 0; }
FAST=${OMNI_FAST_MODEL:-$OMNI_MODEL}
unset ANTHROPIC_API_KEY
export ANTHROPIC_BASE_URL="$URL" ANTHROPIC_AUTH_TOKEN="$KEY" ANTHROPIC_MODEL="$OMNI_MODEL" \
       ANTHROPIC_DEFAULT_OPUS_MODEL="$OMNI_MODEL" ANTHROPIC_DEFAULT_SONNET_MODEL="$OMNI_MODEL" \
       ANTHROPIC_DEFAULT_HAIKU_MODEL="$FAST" CLAUDE_CODE_SUBAGENT_MODEL="${OMNI_AGENT_MODEL:-$OMNI_MODEL}" ROPESRIC_LANE=omni
# Auto mode adds a classifier model call before each action — slow on gateway models.
# Default this lane to acceptEdits unless the caller chose a mode.
case " $* " in *" --permission-mode "*) exec claude "$@" ;; *) exec claude --permission-mode acceptEdits "$@" ;; esac
