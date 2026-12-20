# Install guide

> Do not skip [RISKS.md](RISKS.md). This changes TV software and can brick a TV
> on a mismatched model/firmware. Everything below runs on **your own** TV.

## 1. Prerequisites

### a) Root SSH access to your TV
This project does **not** provide a jailbreak/exploit, and never will. You must
obtain root (dropbear SSH, typically on port 8008) on your own TV first. Use the
established community method for your VIDAA generation — the upstream project
[nineodernein/hisense-vidaa-clean-home](https://github.com/nineodernein/hisense-vidaa-clean-home)
documents the agent-assisted access workflow it uses, and the
[alvidaa](https://github.com/carteakey/alvidaa) project has device research.
Confirm you can run:

```bash
ssh -p 8008 -i /path/to/your_tv_key root@YOUR_TV_IP 'uname -a'
```

If you can't get root, stop here — the rest cannot work.

### b) A free TMDB key (and optionally Trakt)
Copy the config template and fill in your own keys:

```bash
cp config.example.js config.js
# edit config.js — add your TMDB API read key; Trakt is optional
```

`config.js` is git-ignored. Never commit real keys.

### c) Node.js on your computer (to build the launcher bundle).

## 2. Integrate the overlay into YOUR launcher bundle

The home screen is an overlay that must be combined with your TV's own launcher
bundle (`/APPS/channelA/operation-ui/apps/launcher/js/app.js`) plus your
`config.js`, producing a "candidate" bundle you then deploy.

- **Reference path (same bundle family as upstream):** the overlay drops into an
  alvidaa/clean-home-style bundle by replacing its dock module with
  `launcher/native-dock.js` and injecting the icon config and `OwnerVeilConfig`
  from `config.js`.
- **Other models / a stock bundle:** integrating the overlay into a different
  bundle shape is the device-specific part. This is exactly what the upstream
  project's **agent-assisted workflow** is for — point a coding agent at your TV
  and the upstream repo, and let it adapt the integration and pin the paths for
  your model. Do not flash a blind `.bin`/`.pkg`.

Save the result as `build/candidate-home.js`.

> Record your **stock** bundle hash before you change anything — you'll need it
> in the next step and for safe rollback:
> ```bash
> ssh -p 8008 -i KEY root@TV 'md5sum /APPS/channelA/operation-ui/apps/launcher/js/app.js'
> ```

## 3. Pin the safety hash

Edit `scripts/tv/swap.sh` and set `STOCK_MD5` to the hash you just recorded. The
swap script refuses to run until this matches your TV's current stock bundle, so
it cannot overwrite the wrong file. Leave it as the placeholder and `install`
will fail closed by design.

## 4. Deploy

```bash
TV_HOST=YOUR_TV_IP \
TV_PORT=8008 \
SSH_KEY=/path/to/your_tv_key \
CANDIDATE=./build/candidate-home.js \
./scripts/deploy.sh
```

This uploads the control server, the phone remote and your candidate bundle,
backs up your stock launcher (first run only), starts the server, and swaps the
home screen. The control server can take 1–2 minutes to begin listening.

## 5. Use the phone remote

On the new home screen a QR code appears top-right ("Phone remote — scan to
control"). Scan it from a phone on the same network, then tap **Add to Home
Screen** to pin it. Typing in the box goes to whatever app is on the TV
(including YouTube); for voice, tap your phone keyboard's mic.

## 6. Roll back

```bash
TV_HOST=YOUR_TV_IP SSH_KEY=/path/to/your_tv_key ./scripts/uninstall.sh
```

Restores your original Hisense home screen from the backup and stops the server.
See [RECOVERY.md](RECOVERY.md) if anything looks wrong.
