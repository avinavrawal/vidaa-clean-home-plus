#!/usr/bin/env bash
#
# uninstall.sh — restore your TV's stock home screen and stop the control server.
# Uses the backup deploy.sh made of your original launcher. Requires a verified backup and a running engine.
#
# Usage:
#   TV_HOST=192.168.1.50 TV_PORT=8008 SSH_KEY=~/.ssh/tv_key ./scripts/uninstall.sh
#
set -euo pipefail
: "${TV_HOST:?set TV_HOST}"
: "${SSH_KEY:?set SSH_KEY}"
TV_PORT="${TV_PORT:-8008}"
SSH=(ssh -p "$TV_PORT" -i "$SSH_KEY" -o BatchMode=yes root@"$TV_HOST")
VEIL=/var/local/alvidaa/clean-home-veil
SRV=/var/local/alvidaa/stremio-server

HERE="$(cd "$(dirname "$0")/.." && pwd)"
source "$HERE/scripts/result.sh"
run_swap rollback

echo ">> stopping the control server"
"${SSH[@]}" '
  BB=/usr/local/bin/busybox
  P=$($BB netstat -ltnp 2>/dev/null | $BB grep 127.0.0.1:11471 | $BB sed "s#.* \([0-9]*\)/phoenix.*#\1#")
  [ -n "$P" ] && kill $P 2>/dev/null && echo "   stopped pid $P" || echo "   server was not running"
'
echo "Check the original Home on the TV. Preserve backups and shared app files."
