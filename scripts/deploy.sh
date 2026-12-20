#!/usr/bin/env bash
#
# deploy.sh — push the launcher, control server and phone remote to a TV you
# already have root SSH access to, then swap in the new home screen.
#
# This automates the *deployment* only. It does NOT root your TV and does NOT
# integrate the overlay into a stock bundle for you — see docs/INSTALL.md for
# both prerequisites. It operates solely on your own device over your own SSH
# connection, writes only to writable areas, and keeps a rollback (uninstall.sh).
#
# Usage:
#   TV_HOST=192.168.1.50 TV_PORT=8008 SSH_KEY=~/.ssh/tv_key \
#   CANDIDATE=./build/candidate-home.js ./scripts/deploy.sh
#
# Required env:
#   TV_HOST    TV IP address (find it in the TV's network settings)
#   SSH_KEY    path to the private key that logs into the TV as root
#   CANDIDATE  path to the launcher bundle you built for YOUR TV
#              (stock bundle + this overlay; see docs/INSTALL.md "Integrate")
# Optional:
#   TV_PORT    SSH port (default 8008)
#
set -euo pipefail

: "${TV_HOST:?set TV_HOST to your TV IP address}"
: "${SSH_KEY:?set SSH_KEY to your TV root private key}"
: "${CANDIDATE:?set CANDIDATE to your built launcher bundle}"
TV_PORT="${TV_PORT:-8008}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
SSH=(ssh -p "$TV_PORT" -i "$SSH_KEY" -o BatchMode=yes root@"$TV_HOST")
SRV=/var/local/alvidaa/stremio-server
VEIL=/var/local/alvidaa/clean-home-veil

echo ">> target: root@$TV_HOST:$TV_PORT"
"${SSH[@]}" 'echo "   connected: $(uname -a 2>/dev/null | cut -c1-40)"'

echo ">> staging directories"
"${SSH[@]}" "mkdir -p $SRV/remote $VEIL /var/local/alvidaa/native-home/backup"

echo ">> uploading control server + phone remote"
"${SSH[@]}" "cat > $SRV/ctrl.js"      < "$HERE/server/ctrl.js"
"${SSH[@]}" "cat > $SRV/ctrl.sh"      < "$HERE/scripts/tv/ctrl.sh"
"${SSH[@]}" "cat > $VEIL/swap.sh"     < "$HERE/scripts/tv/swap.sh"
for f in remote.html input.js qrcode-generator.js icon-192.png icon-512.png apple-touch-icon.png; do
  "${SSH[@]}" "cat > $SRV/remote/$f" < "$HERE/remote/$f"
done
"${SSH[@]}" "chmod 644 $SRV/remote/* && chmod +x $SRV/ctrl.sh $VEIL/swap.sh"

echo ">> uploading launcher bundle (candidate)"
"${SSH[@]}" "cat > $VEIL/candidate-home.js" < "$CANDIDATE"

echo ">> backing up your stock launcher (first run only), then swapping"
"${SSH[@]}" '
  APP=/APPS/channelA/operation-ui/apps/launcher/js/app.js
  B=/var/local/alvidaa/native-home/backup
  [ -f "$B/app.js.stock" ] || cp -p "$APP" "$B/app.js.stock"
'
echo "   >> IMPORTANT: edit swap.sh STOCK_MD5 to your stock hash before first install (see docs/INSTALL.md)."

echo ">> (re)starting control server"
"${SSH[@]}" 'sh -s' <<'REMOTE'
BB=/usr/local/bin/busybox
P=$($BB netstat -ltnp 2>/dev/null | $BB grep 127.0.0.1:11471 | $BB sed 's#.* \([0-9]*\)/phoenix.*#\1#')
[ -n "$P" ] && kill $P 2>/dev/null
sleep 2
/bin/sh -c 'trap "" HUP; exec /bin/sh /var/local/alvidaa/stremio-server/ctrl.sh' >/dev/null 2>&1 </dev/null &
REMOTE

echo ">> swapping the home screen (CAND=candidate-home.js, mode=switch)"
"${SSH[@]}" 'sh -s' <<'REMOTE'
CAND=/var/local/alvidaa/clean-home-veil/candidate-home.js /bin/sh -c 'trap "" HUP; exec /bin/sh /var/local/alvidaa/clean-home-veil/swap.sh switch' >/dev/null 2>&1 </dev/null &
REMOTE

sleep 6
echo ">> result:"
"${SSH[@]}" 'cat /var/local/alvidaa/clean-home-veil/swap.done 2>/dev/null || echo "   (swap still running — give it up to a minute, then re-check swap.done)"'
echo ">> done. The control server can take 1-2 minutes to start listening."
echo "   Roll back any time with: TV_HOST=$TV_HOST SSH_KEY=$SSH_KEY ./scripts/uninstall.sh"
