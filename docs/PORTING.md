# Private build requirements

This fork publishes the launcher overlay and deployment tools. The firmware-specific integration process used for the maintainer's TV is missing from the public package. There is no generic installer or prebuilt launcher here.

## What belongs in a private build

- Preserve the owner's original TV module and its stock routes. The [entry wrapper](../launcher/native-entry.js) expects a VIDAA SDK and a vendor launcher factory. It replaces the Launcher component only when those contracts exist.
- Review the [platform adapter](../launcher/native-platform.js), [core](../launcher/native-core.js), [dock](../launcher/native-dock.js) and other [launcher sources](../launcher/) against the target. The core defines the component that the dock extends. The browser demo uses a mock SDK and omits native startup.
- For metadata, copy [config.example.js](../config.example.js) to private `config.js` and supply your own TMDB key and optional Trakt client ID. Leave user tokens blank. The private integration must provide the configuration before the dock loads. Deploy does not read config.js or install streaming apps.
- Keep the integrated output at `build/candidate-home.js`. Verify its provenance, syntax, target paths, original file fingerprints, ownership and [recovery](RECOVERY.md) independently. Never publish vendor code, account data or patched bundles.

For a new model, start with a [compatibility report](COMPATIBILITY.md). The [upstream project](https://github.com/nineodernein/hisense-vidaa-clean-home) maintains separate research tools and device profiles. Its results do not validate this fork.
