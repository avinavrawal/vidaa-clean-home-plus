# Is my TV compatible?

Open Settings and look for About, Support or System Information. Note the retail model and full software version. Keep the serial number private.

| What you have | What to do |
| --- | --- |
| A desktop browser | [Try both demos](../README.md#try-it-on-your-computer) without a TV. |
| Toshiba 55M650ME with V0000.09.09C.P0930 | This is the maintainer's reference for this fork. Review the additional requirements below. |
| Another model or software version, including a newer update | Stop before deployment. [Request a review](https://github.com/avinavrawal/vidaa-clean-home-plus/issues/new?template=compatibility.yml). |
| Android TV, Google TV, Fire TV or Roku | The native VIDAA launcher does not apply. |

## What the reference means

The original setup used this model and firmware. The public package has not been validated end to end on a fresh TV. The [upstream compatibility notes](https://github.com/nineodernein/hisense-vidaa-clean-home/blob/main/COMPATIBILITY.md) describe a different reference unit and community reports. Those reports do not establish support for Plus.

The first-install script assumes the exact launcher path, stock file, ownership, cache directories and restart behaviour in [swap.sh](../scripts/tv/swap.sh). Its reference stock SHA-256 is `42ff3268aa9a0e65b1713439c9dad26e6f48c4d7ce1475da1e4364b71c44d9d1`. A matching file alone cannot validate a candidate or prove recovery works.

Only continue with a separately reviewed private build and [independent recovery](RECOVERY.md). Do not change a fingerprint to force a different firmware through the checks. See [setup](INSTALL.md).
