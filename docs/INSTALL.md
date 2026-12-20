# Set up Clean Home Plus

## Try the demos first

[Download the ZIP](https://github.com/avinavrawal/vidaa-clean-home-plus/archive/refs/heads/restore-offline-launcher-builder.zip), extract it and open **preview.html** directly. Click **Try the remote** to open the second demo. If you see source code, extract the archive and open the HTML file in a browser instead of viewing it on GitHub.

## Check your setup locally

For guided help, use the [AI setup prompt](../README.md#set-up-with-ai).

In Terminal, open the extracted project folder. On macOS you can type `cd `, drag the folder into Terminal and press Return. With Bash and [Node.js](https://nodejs.org/) installed, run

```bash
bash scripts/setup.sh
```

Enter the retail model and full software version. The assistant matches the reference profile and checks source files, your private backup and the candidate locally. It never contacts the TV in this mode. To check only the downloaded project, run `bash scripts/check.sh`.

## Build Home locally

The guided build is for the exact [reference profile](COMPATIBILITY.md). Use a current Node.js LTS release and Bash. You need a separately verified, unmodified original launcher from your own TV. The assistant cannot retrieve it for you.

1. Keep a separate recovery copy. Place the original in `.private/stock/home.js` under the extracted project. Use a regular file, never a symlink. If you already run a custom launcher, stop before any installation.
2. Optionally create `.private/metadata.json` with your own `tmdbKey` and optional `traktClientId` string values. Omit the file to skip metadata. Keep the file and resulting bundle private.
3. Run the build and then verify it. Both operations are offline.

```bash
bash scripts/setup.sh --build
bash scripts/setup.sh
```

The first command checks the reference SHA-256 and writes only `.private/plus-home/home.js`. It refuses existing output. The second reassembles the expected bundle in memory and checks that it matches. If the source or configuration changed, preserve the old directory privately and build afresh. Never change the reference hash to accept a different original.

The guided path leaves the saver alone and does not install custom media or icon packs. The separate [advanced builder](PORTING.md#offline-private-build) creates Home and saver outputs in a different folder.

## Before a TV install

Stop here unless **all** of these are true.

- [ ] You have the [exact reference profile](COMPATIBILITY.md), an unmodified stock launcher and authorised root SSH access on your own TV.
- [ ] You have read the [risks](RISKS.md), verified the stock SHA-256 independently and prepared [recovery](RECOVERY.md) outside the Home interface.
- [ ] You reviewed the generated Home module and verified the local build. The backup, paths and recovery plan match this device.
- [ ] You have no conflicting installation in the shared server and backup directories. Deployment can overwrite existing server files and stop a running service. This procedure supports first installs only.

If anything is missing, stay with the demo and [request help](https://github.com/avinavrawal/vidaa-clean-home-plus/issues/new?template=compatibility.yml). Never post a bundle or credentials.

## First install

Keep the original launcher in `.private/stock/home.js` and the reviewed integrated build in `.private/plus-home/home.js`, both under the project root. Both paths are ignored by Git. Keep another verified backup separately. Do not paste either file into an AI chat.

Run the local assessment above first. A matching hash, expected code markers and valid syntax cannot guarantee the build will run. If a file is missing, follow [build requirements](PORTING.md) or [recovery](RECOVERY.md). Do not rename other files to pass these checks.

**Only after completing the checklist**, start the guided install in your own interactive Terminal.

```bash
bash scripts/setup.sh --install
```

You need the TV’s private IPv4 address, SSH port and absolute path to your existing SSH key. Verify the SSH host key independently in advance. Keep these details locally for recovery. The guided installer does not save a connection profile.

- Press Return at the final prompt to cancel without connecting.
- Typing `INSTALL` allows the script to contact the TV, check live stock and cache state, upload files, back up the launcher and restart Home. The reference fingerprint is set on the uploaded script only. No source edits are required.
- Wait for `OK mode=install`. If the result is unclear, stop and follow [recovery](RECOVERY.md). Do not retry.
- Check Home, launching an app, returning with the physical remote, HDMI switching and volume. Only confirm success if the checks pass.

## Phone remote

1. Keep the phone and TV on the same trusted home network. Wait up to two minutes for the control server.
2. Scan the **Phone remote** QR on Home. Keep its URL private. The current QR implementation needs a usable global IPv6 address on the TV and local IPv6 connectivity to the phone.
3. Try navigation, then select a search field on the TV and type on the phone. Support varies by app. Use your keyboard microphone for dictation.
4. Optionally choose Add to Home Screen in your browser if available.

| Symptom | Next check |
| --- | --- |
| Offline demo instead of Connected | Open the QR link on your phone. A local HTML file always runs in demo mode. |
| No QR or unreachable TV | Check IPv6 availability and guest Wi-Fi isolation. Do not expose ports to the internet. |
| Empty rows | Check the source app, account and playback progress. Metadata needs your own configured keys. |
| Home is blank or the command failed | Preserve the backup and recovery session. [Review recovery](RECOVERY.md) before doing anything else. |

If the setup helped, [support ongoing development](../DONATE.md) or [share your results](https://github.com/avinavrawal/vidaa-clean-home-plus/issues/new?template=compatibility.yml).
