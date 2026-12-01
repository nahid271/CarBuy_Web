#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root/preview-app"
npm ci
NEXT_PUBLIC_ACCOUNT_URL="${NEXT_PUBLIC_ACCOUNT_URL:-https://carbuy-member-accounts.sure-tuna-4930.chatgpt.site/account}" npm run build
rm -rf "$repo_root/preview"
mkdir -p "$repo_root/preview"
cp -R out/. "$repo_root/preview/"
touch "$repo_root/.nojekyll"
