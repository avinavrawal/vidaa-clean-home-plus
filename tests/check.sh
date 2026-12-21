#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
bash scripts/check.sh
node tests/start.js
node tests/preview.js
node tests/remote.js
node tests/check-bundle.mjs
node tests/build-cli.mjs
node tests/home-only.mjs
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
printf '#!/bin/sh\ntouch "$FLAG"\nexit 1\n' > "$scratch/ssh"
chmod +x "$scratch/ssh"
unset STOCK_BACKUP
export PATH="$scratch:$PATH" FLAG="$scratch/contacted" TV_HOST=example.invalid SSH_KEY="$scratch/ssh" CANDIDATE=config.example.js
if bash scripts/deploy.sh >"$scratch/output" 2>&1; then exit 1; fi
grep -q 'Missing STOCK_BACKUP' "$scratch/output"
test ! -e "$FLAG"
reject() {
  local pattern="$1"
  shift
  if "$@" >"$scratch/output" 2>&1; then echo "Unexpected success"; exit 1; fi
  grep -q "$pattern" "$scratch/output"
  test ! -e "$FLAG"
}
reject 'Unverified model' bash scripts/setup.sh <<< 'Other'
reject 'Unverified firmware' bash scripts/setup.sh <<< $'55M650ME\nOther'
reject 'interactive terminal' bash scripts/setup.sh --install </dev/null
reject 'Original differs' env STOCK_BACKUP="$scratch/ssh" node scripts/verify-build.js
node tests/build.js
source scripts/result.sh
VEIL=/mock
sleep() { :; }
fake_ssh() { if [[ "$1" == "sh -s"* ]]; then cat >/dev/null; else echo "$reply"; fi; }
SSH=(fake_ssh)
reply='OK mode=install new=123'
run_swap install
for reply in 'FAIL backup' 'OK mode=rollback new=123' ''; do
  if run_swap install 2>/dev/null; then exit 1; fi
done
echo 'Installer guards and result handling passed'
