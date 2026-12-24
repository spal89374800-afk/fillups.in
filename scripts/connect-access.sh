#!/usr/bin/env bash
# Aapki approval se IS machine ko Cloudflare aur (optional) backend VPS ka access deta hai.
# Koi password ya API token chat me paste nahi karna padta.
#
# Chalane ka tareeqa:
#   bash scripts/connect-access.sh                 # sirf Cloudflare
#   bash scripts/connect-access.sh user@1.2.3.4    # Cloudflare + backend VPS SSH
set -euo pipefail

if ! command -v npx >/dev/null 2>&1; then
  echo "ERROR: Node/npx nahi mila. Pehle Node.js install karein."
  exit 1
fi

echo "==> Step 1: Cloudflare OAuth approval (browser khulega, 'Allow' aapko click karna hai)"
npx wrangler login

echo "==> Step 2: Access verify"
npx wrangler whoami

if [[ -n "${1:-}" ]]; then
  VPS="$1"
  echo "==> Step 3: Backend VPS SSH access setup for: $VPS"
  if [[ ! -f "$HOME/.ssh/id_ed25519" ]]; then
    ssh-keygen -t ed25519 -N "" -f "$HOME/.ssh/id_ed25519"
  fi
  ssh-copy-id "$VPS"
  ssh -o BatchMode=yes "$VPS" 'echo SSH_ACCESS_OK'
fi

echo "==> READY: ab main is machine se Cloudflare/VPS ke commands khud chala sakta hoon."
