#!/usr/bin/env bash
# Local assessment by default. Only the explicitly requested interactive install can use SSH.
set -euo pipefail
cd "$(dirname "$0")/.."
stop() { printf '\nStopped. %s\n' "$1" >&2; exit 1; }
ask() {
  printf '%s ' "$1" >&2
  IFS= read -r answer || stop "Input ended."
}
confirm() {
  ask "$1 [yes/no]"
  [[ "$answer" == yes ]] || stop "See docs/RECOVERY.md before proceeding."
}
mode="${1:---check}"
case "$mode" in
  --check|--build) ;;
  --install) [[ -t 0 && -t 1 ]] || stop "Run the installation yourself in an interactive terminal." ;;
  --help) echo 'bash scripts/setup.sh [--check | --build | --install]'; exit 0 ;;
  *) stop "Unknown option. Use --help." ;;
esac
echo "VIDAA Clean Home Plus · First installation"
echo "Local assessment. Enter the model and software version from Settings > About."
echo "Do not enter a serial number, password, account ID or pairing code."
ask 'Retail model (without brand):'
[[ "$answer" == 55M650ME ]] || stop "Unverified model. Use preview.html or request a review via docs/COMPATIBILITY.md."
ask 'Full software version:'
[[ "$answer" == V0000.09.09C.P0930 ]] || stop "Unverified firmware. Stay with preview.html and see docs/COMPATIBILITY.md."
echo 'Reference labels match. Actual hardware and recovery are still unverified.'
bash scripts/check.sh
echo 'Checking your private backup and prepared build locally...'
export STOCK_BACKUP="$PWD/.private/stock/home.js"
export CANDIDATE="$PWD/.private/plus-home/home.js"
[[ -f "$STOCK_BACKUP" ]] || stop "Missing your original .private/stock/home.js. See docs/RECOVERY.md."
if [[ "$mode" == --build ]]; then
  node scripts/home-only.mjs --build
  exit 0
fi
[[ -f "$CANDIDATE" ]] || stop "No guided build yet. See docs/INSTALL.md and run bash scripts/setup.sh --build after reviewing your backup."
node scripts/home-only.mjs --verify
echo 'Local checks passed. This does not prove the candidate will boot.'
if [[ "$mode" == --check ]]; then
  echo 'No TV connection made. Review docs/INSTALL.md and docs/RECOVERY.md before deciding whether to proceed.'
  exit 0
fi
echo 'WARNING: installing replaces Home, uploads a LAN service and restarts the TV interface.'
echo 'A failed install can leave Home unusable. Never use this to update an existing install.'
confirm 'Do you own this TV, have authorised root SSH and know the host key is already verified?'
confirm 'Have you independently tested recovery without Home and kept a separate recovery session open?'
confirm 'Have you reviewed this build and confirmed stock Home with no conflicting server or backup files?'
ask 'TV private IPv4 address:'
TV_HOST="$answer"
node -e '
const ip=process.argv[1];
if (!require("net").isIPv4(ip) || !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)) process.exit(1);
' "$TV_HOST" || stop "Expected a private home-network IPv4 address."
ask 'SSH port [8008]:'
TV_PORT="${answer:-8008}"
[[ "$TV_PORT" =~ ^[1-9][0-9]{0,4}$ && "$TV_PORT" -le 65535 ]] || stop "Invalid port."
ask 'Absolute path to existing SSH key (path only):'
SSH_KEY="$answer"
[[ "$SSH_KEY" == /* && -f "$SSH_KEY" && -r "$SSH_KEY" ]] || stop "Expected a readable local file."
export TV_HOST TV_PORT SSH_KEY
echo "Target: $TV_HOST port $TV_PORT. First install only."
echo 'For rollback use bash scripts/uninstall.sh with TV_HOST, TV_PORT and SSH_KEY set again. See docs/RECOVERY.md.'
ask 'Type INSTALL to connect and deploy, or press Return to cancel:'
[[ "$answer" == INSTALL ]] || stop "Cancelled before connecting."
bash scripts/deploy.sh || stop "State uncertain. Do not retry. Follow docs/RECOVERY.md."
echo 'Test Home, app launch and return, HDMI input and volume with your physical remote.'
ask 'Did all four checks pass? [yes/no]'
if [[ "$answer" == yes ]]; then
  echo 'For phone pairing see docs/INSTALL.md. Optional support: https://github.com/avinavrawal/vidaa-clean-home-plus/blob/main/DONATE.md'
else
  stop "See docs/RECOVERY.md. Do not repeat the installation."
fi
