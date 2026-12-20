# Set up Clean Home Plus

## Try the demos first

[Download the ZIP](https://github.com/avinavrawal/vidaa-clean-home-plus/archive/refs/heads/main.zip), extract it and open **preview.html** directly. Click **Try the remote** to open the second demo. If you see source code, extract the archive and open the HTML file in a browser instead of viewing it on GitHub.

## Check the project locally

In Terminal, open the extracted project folder. On macOS you can type `cd `, drag the folder into Terminal and press Return. With Bash and [Node.js](https://nodejs.org/) installed, run

```bash
bash scripts/check.sh
```

This checks local files and syntax without contacting the TV. A pass does not establish TV support.

## Before a TV install

Stop here unless **all** of these are true.

- [ ] You have the [exact reference profile](COMPATIBILITY.md), an unmodified stock launcher and authorised root SSH access on your own TV.
- [ ] You have read the [risks](RISKS.md), verified the stock SHA-256 independently and prepared [recovery](RECOVERY.md) outside the Home interface.
- [ ] You have a reviewed, device-specific `build/candidate-home.js` created privately from your own original launcher and the Plus overlay. The [offline builder](PORTING.md#offline-private-build) requires private original modules and independently verified fingerprints. A copy of the stock file, an individual overlay file or a renamed ZIP will not work. See [build requirements](PORTING.md).
- [ ] You have no conflicting installation in the shared server and backup directories. Deployment can overwrite existing server files and stop a running service. This procedure supports first installs only.

If anything is missing, stay with the demo and [request help](https://github.com/avinavrawal/vidaa-clean-home-plus/issues/new?template=compatibility.yml). Never post a bundle or credentials.

## First install for an already prepared device

The stock fingerprint is deliberately unset. After reviewing all the checks above, replace only the placeholder on the `STOCK_MD5=` assignment in your **private** copy of `scripts/tv/swap.sh` with the reference MD5 from that file's header. Never substitute a different device's hash. MD5 is a compatibility check, not authentication.

Set these values in the same terminal. Replace the example host, private key path and port with your existing SSH settings.

```bash
export TV_HOST="your-tv-host"
export TV_PORT="8008"
export SSH_KEY="$HOME/.ssh/your-tv-key"
export CANDIDATE="$PWD/build/candidate-home.js"
bash scripts/check.sh --install
```

The extra local checks cover the key file, bundle syntax and reference pin. They cannot judge what the bundle does. Verify the SSH host identity separately. Keep your recovery session open.

**The following command writes to your TV and restarts Home.** Run it once only after the checks pass.

```bash
bash scripts/deploy.sh
```

Wait for `OK mode=install`. A timeout, connection loss or failure means the state is uncertain. Stop and follow [recovery](RECOVERY.md). A successful result confirms the script completed. Check Home, app launch, return with the physical remote, HDMI switching and volume yourself.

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
