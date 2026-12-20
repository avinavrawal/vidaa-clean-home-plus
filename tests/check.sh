#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
bash scripts/check.sh
node tests/preview.js
node tests/remote.js
node tests/check-bundle.mjs
node tests/build-cli.mjs
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
printf '#!/bin/sh\ntouch "$FLAG"\nexit 1\n' > "$scratch/ssh"
chmod +x "$scratch/ssh"
export PATH="$scratch:$PATH" FLAG="$scratch/contacted" TV_HOST=example.invalid SSH_KEY="$scratch/ssh" CANDIDATE=config.example.js
if bash scripts/deploy.sh >"$scratch/output" 2>&1; then exit 1; fi
grep -q 'Reference fingerprint unconfirmed' "$scratch/output"
test ! -e "$FLAG"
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
