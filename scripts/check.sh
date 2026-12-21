#!/usr/bin/env bash
# Local files only. Never contacts a TV, loads user config or prints secrets.
set -eu
cd "$(dirname "$0")/.."
fail() { echo "Stop: $* " >&2; exit 1; }
case "${1:-}" in ""|--install) ;; *) fail "Usage: bash scripts/check.sh [--install]" ;; esac
command -v node >/dev/null || fail "Install Node.js first."
for file in start.html start.js preview.html config.example.js server/ctrl.js remote/{remote.html,input.js,qrcode-generator.js,apple-touch-icon.png,icon-192.png,icon-512.png} scripts/{deploy,uninstall,result,tv/ctrl,tv/swap}.sh launcher/native-{actions,core,dock,entry,media,platform,saver,video}.js; do
  [ -s "$file" ] || fail "Missing $file. Extract the entire ZIP again."
  case "$file" in
    *.js) node --check "$file" >/dev/null 2>&1 || fail "Cannot parse $file" ;;
    scripts/tv/*) sh -n "$file" ;;
    *.sh) bash -n "$file" ;;
  esac
done
echo "Source check passed. TV compatibility and recovery are still unverified."
if [ "${1:-}" = --install ]; then
  command -v ssh >/dev/null || fail "Missing SSH client."
  [ -f "${SSH_KEY:-}" ] && [ -r "$SSH_KEY" ] || fail "Check SSH_KEY."
  [ -f "${CANDIDATE:-}" ] && [ -s "$CANDIDATE" ] || fail "Missing private bundle. See docs/INSTALL.md."
  node --check < "$CANDIDATE" >/dev/null 2>&1 || fail "Bundle syntax check failed."
  grep -Eq '^STOCK_MD5=e988dfe7992a8d2eecea72c24896de05([[:space:]]|$)' scripts/tv/swap.sh || fail "Reference fingerprint unconfirmed. See docs/COMPATIBILITY.md."
fi
