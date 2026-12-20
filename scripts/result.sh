# Sourced by deploy and uninstall. Clear stale status before each detached operation.
run_swap() {
  local mode="$1" result attempt
  case "$mode" in install|rollback) ;; *) return 1 ;; esac
  "${SSH[@]}" "sh -s -- $mode" <<'REMOTE'
set -eu
cd /var/local/alvidaa/clean-home-veil
test -s swap.sh
rm -f swap.done
export CAND="$PWD/candidate-home.js"
/bin/sh -c 'trap "" HUP; exec /bin/sh ./swap.sh "$1"' sh "$1" >/dev/null 2>&1 </dev/null &
REMOTE
  for ((attempt=0; attempt<45; attempt++)); do
    sleep 2
    result=$("${SSH[@]}" "if [ -s $VEIL/swap.done ]; then cat $VEIL/swap.done; fi")
    case "$result" in
      "OK mode=$mode "*) echo "$result"; return 0 ;;
      "") continue ;;
      *) echo "Unexpected result: $result. Stop and see docs/RECOVERY.md" >&2; return 1 ;;
    esac
  done
  echo "No confirmed result. Do not retry. See docs/RECOVERY.md" >&2
  return 1
}
