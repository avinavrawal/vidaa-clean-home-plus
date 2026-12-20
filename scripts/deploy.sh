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

case "$CANDIDATE" in /*) ;; *) CANDIDATE="$PWD/$CANDIDATE" ;; esac
case "$SSH_KEY" in /*) ;; *) SSH_KEY="$PWD/$SSH_KEY" ;; esac
export SSH_KEY CANDIDATE
bash "$HERE/scripts/check.sh" --install
digest=$(node -e 'const fs=require("fs");console.log(require("crypto").createHash("sha256").update(fs.readFileSync(process.argv[1])).digest("hex"))' "$CANDIDATE")
PIN=$(sed -n 's/^STOCK_MD5=\([0-9a-f]*\).*/\1/p' "$HERE/scripts/tv/swap.sh")
echo ">> Checking original launcher and cache before uploading anything"
"${SSH[@]}" "sh -s -- $PIN" <<'REMOTE'
set -eu
app=/APPS/channelA/operation-ui/apps/launcher/js/app.js
cache=/var/local/hisenseUI/cobalt_home/.cache/cobalt
backup=/var/local/alvidaa/native-home/backup
command -v sha256sum >/dev/null || { echo "Stop: SHA-256 unavailable" >&2; exit 1; }
sha=$(sha256sum "$app")
[ "${sha%% *}" = 42ff3268aa9a0e65b1713439c9dad26e6f48c4d7ce1475da1e4364b71c44d9d1 ] || { echo "Stop: wrong stock SHA-256" >&2; exit 1; }
sum=$(/bin/md5sum "$app")
[ "${sum%% *}" = "$1" ] || { echo "Stop: unknown or modified launcher" >&2; exit 1; }
for d in compiled_js uncompiled_js; do
  [ -d "$cache/$d" ] && [ ! -e "$backup/$d" ] || { echo "Stop: check cache or existing backup" >&2; exit 1; }
done
if [ -e "$backup/app.js.stock" ]; then
  sum=$(/bin/md5sum "$backup/app.js.stock")
  [ "${sum%% *}" = "$1" ] || { echo "Stop: unexpected backup" >&2; exit 1; }
fi
REMOTE

echo ">> staging directories"
"${SSH[@]}" "mkdir -p $SRV/remote $SRV/appdata $VEIL /var/local/alvidaa/native-home/backup"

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

uploaded=$("${SSH[@]}" "sha256sum $VEIL/candidate-home.js")
[ "${uploaded%% *}" = "$digest" ] || { echo "Stop: upload verification failed" >&2; exit 1; }

echo ">> backing up your stock launcher (first run only), then swapping"
"${SSH[@]}" '
  APP=/APPS/channelA/operation-ui/apps/launcher/js/app.js
  B=/var/local/alvidaa/native-home/backup
  [ -f "$B/app.js.stock" ] || cp -p "$APP" "$B/app.js.stock"
'


echo ">> (re)starting control server"
"${SSH[@]}" 'sh -s' <<'REMOTE'
BB=/usr/local/bin/busybox
P=$($BB netstat -ltnp 2>/dev/null | $BB grep 127.0.0.1:11471 | $BB sed 's#.* \([0-9]*\)/phoenix.*#\1#')
[ -n "$P" ] && kill $P 2>/dev/null
sleep 2
/bin/sh -c 'trap "" HUP; exec /bin/sh /var/local/alvidaa/stremio-server/ctrl.sh' >/dev/null 2>&1 </dev/null &
REMOTE

source "$HERE/scripts/result.sh"
run_swap install
echo "Check Home and the physical remote on the TV. See docs/INSTALL.md for acceptance checks."
