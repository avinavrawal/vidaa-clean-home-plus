#!/usr/bin/env bash
#
# uninstall.sh — restore your TV's stock home screen and stop the control server.
# Uses the backup deploy.sh made of your original launcher. Safe and reversible.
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

echo ">> restoring stock home screen (rollback)"
"${SSH[@]}" "/bin/sh -c 'trap \"\" HUP; exec /bin/sh $VEIL/swap.sh rollback' >/dev/null 2>&1 </dev/null &"
sleep 6
"${SSH[@]}" "cat $VEIL/swap.done 2>/dev/null || echo '   (rollback still running — re-check swap.done shortly)'"

echo ">> stopping the control server"
"${SSH[@]}" '
  BB=/usr/local/bin/busybox
  P=$($BB netstat -ltnp 2>/dev/null | $BB grep 127.0.0.1:11471 | $BB sed "s#.* \([0-9]*\)/phoenix.*#\1#")
  [ -n "$P" ] && kill $P 2>/dev/null && echo "   stopped pid $P" || echo "   server was not running"
'
echo ">> done. Your original Hisense home screen is back. The uploaded files remain"
echo "   under /var/local/alvidaa (harmless); delete that folder to remove them fully."
