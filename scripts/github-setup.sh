#!/usr/bin/env bash
# One-time GitHub settings for the Ropesric flow (run it yourself; needs admin rights on the repo).
#   bash scripts/github-setup.sh
# - Only "Rebase and merge" allowed (no merge commits, no squash); branches auto-deleted after merge
# - v2: PR required, linear history, no force pushes/deletion (CI check added once E0-S04 exists)
# - master: PR required, linear history, no force pushes/deletion — only you merge v2 → master
set -euo pipefail
REPO=${REPO:-Ropesric/ropesric.github.io}
gh api -X PATCH "repos/$REPO" -F allow_merge_commit=false -F allow_squash_merge=false -F allow_rebase_merge=true \
  -F delete_branch_on_merge=true -F allow_auto_merge=false >/dev/null && echo "✔ merge methods: rebase only, auto-delete branches"
git ls-remote --exit-code --heads origin v2 >/dev/null 2>&1 || { git push -u origin v2 && echo "✔ pushed v2 to origin"; }
protect() {
  gh api -X PUT "repos/$REPO/branches/$1/protection" --input - >/dev/null <<JSON
{ "required_status_checks": null,
  "enforce_admins": false,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null,
  "required_linear_history": true,
  "allow_force_pushes": false,
  "allow_deletions": false }
JSON
  echo "✔ $1 protected (PR required, linear history, no force push)"
}
protect v2
protect master
echo "After E0-S04 adds CI, require its check on v2 and master (Settings → Branches)."
