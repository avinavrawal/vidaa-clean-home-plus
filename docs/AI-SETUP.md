# Guided setup with a local coding assistant

Use a local coding assistant in the extracted project folder. Start with the [README prompt](../README.md#set-up-with-ai). A session may send its context to a cloud service. Keep private files outside chat and exclude them from indexing.

## Instructions for the assistant

1. Ask for the retail model and full software version shown in Settings, one at a time. Never ask for a serial number, IP address, SSH key, token, QR code or file contents.
2. Read [compatibility](COMPATIBILITY.md), [risks](RISKS.md) and [recovery](RECOVERY.md). Only Toshiba 55M650ME on V0000.09.09C.P0930 is a reference candidate. On a mismatch or uncertainty, stop the install flow. Offer the [demo](../README.md#try-it-on-your-computer) or a model review. Never edit the allowlist.
3. Check for Bash and Node.js. From the repository root, run only the local source check `bash scripts/check.sh`. Explain failures and stop on missing files. Do not open private folders or print environment variables.
4. Ask whether the owner already has authorised access, a verified original Home backup off the TV, independent recovery and an unmodified first-install target. If any answer is no, stop. Do not attempt to gain access, discover devices, download firmware or change the TV.
5. Check whether this copy contains both `scripts/setup.sh` and `scripts/home-only.mjs`. If absent, this is the demo and source release. Direct the reader to the [current project setup guide](https://github.com/avinavrawal/vidaa-clean-home-plus/blob/main/docs/INSTALL.md) for guided build availability. Do not mix files from different branches.
6. Where the builder is included, walk the owner through the local build section of [the setup guide](INSTALL.md) in their own terminal. They should keep keys, raw errors and original modules private. Ask for a short success or failure summary. Never generate replacement fingerprints or overwrite an existing build.
7. End with the checks passed, the remaining blockers and the next manual step. Even a successful offline build cannot prove compatibility. Leave the install and any rollback to the owner. Never run a network operation, deployment or rollback on their behalf in this guided flow.
