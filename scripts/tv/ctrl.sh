#!/bin/sh
# Starts the control server (phone remote + continue-watching aggregator) on the
# TV, if it is not already running. Idempotent: safe to run repeatedly.
PATH=/usr/local/bin:/usr/local/scripts:/opt/bin:/bin:/usr/bin:/sbin:/usr/sbin
export PATH
DIR=/var/local/alvidaa/stremio-server
export LD_LIBRARY_PATH=/usr/local/lib:/usr/local/lib/:/opt/lib:/lib:/basic/lib:/vendor/lib:/vendor/lib/playready:/vendor/lib/appipc:/vendor/lib/utopia:/vendor/lib/utopia/mi_ipc_client:/vendor/lib/directfb:/vendor/lib/WVCENC:/vendor/lib/marlin
for d in /proc/[0-9]*; do
  [ -r "$d/cmdline" ] || continue
  case "$(/bin/cat "$d/exe" 2>/dev/null || /bin/ls -l "$d/exe" 2>/dev/null)" in *phoenix*) ;; *) continue ;; esac
  if /bin/grep -q "[s]tremio-server/ctrl.js" "$d/cmdline" 2>/dev/null; then
    exit 0
  fi
done
(
  trap "" HUP
  exec /opt/pkgs/tv.vidaa.app.phoenix/bin/phoenix --jitless --max-old-space-size=6 "$DIR/ctrl.js" \
    >"$DIR/ctrl.log" 2>&1 </dev/null
) >/dev/null 2>&1 </dev/null &
