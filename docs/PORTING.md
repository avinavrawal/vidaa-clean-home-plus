# Private build requirements

This fork publishes the launcher overlay and deployment tools. The offline builder below assembles a private candidate from the owner’s original modules. It does not establish firmware compatibility. There is no generic installer or prebuilt launcher here.

## What belongs in a private build

- Preserve the owner's original TV module and its stock routes. The [entry wrapper](../launcher/native-entry.js) expects a VIDAA SDK and a vendor launcher factory. It replaces the Launcher component only when those contracts exist.
- Review the [platform adapter](../launcher/native-platform.js), [core](../launcher/native-core.js), [dock](../launcher/native-dock.js) and other [launcher sources](../launcher/) against the target. The core defines the component that the dock extends. The browser demo uses a mock SDK and omits native startup.
- For optional metadata, supply a private JSON file with your own `tmdbKey` and optional `traktClientId` through `--metadata .private/metadata.json`. Deploy does not read this file or install streaming apps.
- Keep all outputs under `.private/`. The [guided Home build](INSTALL.md#build-home-locally) uses only the original Home module. The advanced builder below also assembles a saver. Verify its provenance, syntax, target paths, original file fingerprints, ownership and [recovery](RECOVERY.md) independently. Never publish vendor code, account data or patched bundles.

For a new model, start with a [compatibility report](COMPATIBILITY.md). The [upstream project](https://github.com/nineodernein/hisense-vidaa-clean-home) maintains separate research tools and device profiles. Its results do not validate this fork.

## Offline private build

The [builder](../build.mjs) is adapted from the [upstream builder](https://github.com/nineodernein/hisense-vidaa-clean-home/blob/572e5d5058fa1623c4e80597c6877ed42990d3a3/build.mjs). The included visual atlases retain the MIT notice in [LICENSE.metal-fx.txt](../LICENSE.metal-fx.txt). Keep all applicable notices when redistributing source.

With Node.js installed, run `bash tests/check.sh` for synthetic offline checks. No device or credentials are needed.

For a private build, place your own original Home and saver modules in `.private/stock/home.js` and `.private/stock/saver.js`. Create `.private/profile.json` with an `id` and a `stock` object containing the independently verified SHA-256 values under `home` and `saver`. The [example build configuration](../config.build.example.json) contains no keys. To customize it, copy it under `.private/` and pass `--config .private/build-config.json`. The optional metadata file accepts only `tmdbKey` and `traktClientId` strings. Its values become part of the private output. The builder also accepts `--profile`, `--stock-home`, `--stock-saver`, `--media-dir` and `--out` for paths under `.private/`.

Run `node build.mjs` to write Home, saver, assets and a manifest into a fresh `.private/build/` directory. Choose a fresh output directory if it already exists. The build contains private vendor code. Never publish it, the profile, originals, keys or media. The builder does not contact the TV, install files or certify compatibility. Independently review the output and recovery plan before considering any device-specific procedure. The deployment script expects a separately reviewed private `CANDIDATE` path and does not invoke the builder.
