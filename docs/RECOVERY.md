# Recovery checklist

## Before making changes

- Save a private copy of the original launcher off the TV. Verify its SHA-256 and record file ownership, permissions, model and firmware.
- Verify an independent recovery method that remains available if Home cannot start. A backup on the TV alone is insufficient. Keep a separate authorised session open.
- Preserve existing backups and app data. Do not proceed if another installation uses the same paths or if there is no verified way to recover.
- The rollback script needs a reachable TV, a valid stock backup, the uploaded swap script and a live UI engine. It cannot recover every failure.

## If installation stalls

Do not repeat deployment or run a second swap while the first may be active. Preserve the current state. Privately review the result in `/var/local/alvidaa/clean-home-veil/swap.done` and the corresponding `swap.log`. A missing result does not mean nothing changed.

If the engine is down, access is lost, the backup is uncertain or firmware changed, stop and use your independent recovery plan or qualified service. Never copy a bundle from another TV.

## Return to stock Home

For a completed install on unchanged firmware with verified backups and a live engine, enter the same connection details used during [setup](INSTALL.md). Replace these examples locally and run from the repository root.

```bash
export TV_HOST="your-tv-address"
export TV_PORT="8008"
export SSH_KEY="$HOME/.ssh/your-tv-key"
bash scripts/uninstall.sh
```

Wait for `OK mode=rollback`. Confirm Home, HDMI and app launching yourself. This attempts to restore the original launcher and backed-up caches and stop the control server. It does not remove root access, uploaded files, keys or app data. Do not delete shared directories. If the result is unclear, stop and follow your independent plan.
