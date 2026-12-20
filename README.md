# VIDAA Clean Home Plus

Put your favourite apps, HDMI inputs and unfinished shows on one screen. Use your phone to search instead of clicking through an on-screen keyboard.

**[Download the offline demo](https://github.com/avinavrawal/vidaa-clean-home-plus/archive/refs/heads/main.zip)** · [Set up with AI](#set-up-with-ai) · [Manual setup](docs/INSTALL.md) · [♥ Support the project](DONATE.md)

![Illustration of the Clean Home Plus app dock, playback progress and phone keyboard](docs/preview.jpg)

*Illustration with fictional media. The layout, icons and available rows depend on your TV and apps.*

[Real screenshot gallery](docs/SCREENSHOT-GALLERY.md) · Capture pending

## Try it on your computer

1. Download the ZIP above and extract the entire folder.
2. Double-click **preview.html**. Use ← and → to move through apps, or ↑ and ↓ to change the featured title.
3. Choose **Try the remote**. Swipe, press Home or type a search. The demo shows the action without sending anything to a TV.

No account, API key or installation needed. The demos use sample data and run separately. Open the files directly from disk in a desktop browser.

## Set up with AI

**Experimental · Toshiba 55M650ME on V0000.09.09C.P0930 only.** You can check any model without connecting to it. Installing on the reference TV still requires authorised root access, a verified backup and a verified private build. A failed install can leave Home unusable.

Open the extracted project in a local coding assistant such as Codex or Claude Code. Copy this prompt into a new session.

```text
Help me set up VIDAA Clean Home Plus. Read docs/AI-SETUP.md in this
folder and follow its local checks. Ask for my TV model and software
version first. Explain any blocker in plain language. Keep credentials,
private builds and backups out of chat. Stop before connecting to my TV.
```

**Which download do I need?** The ZIP above includes the demos and local source checks. The [experimental guided builder and installer](https://github.com/avinavrawal/vidaa-clean-home-plus/pull/1) are in a separate draft for testing. [Download the draft ZIP](https://github.com/avinavrawal/vidaa-clean-home-plus/archive/refs/heads/restore-offline-launcher-builder.zip) in a fresh folder and follow its own setup guide. Physical installation remains unverified.

[Check compatibility](docs/COMPATIBILITY.md) · [Read the risks](docs/RISKS.md) · [Recovery](docs/RECOVERY.md)

## What changes on the TV?

| Everyday task | Clean Home Plus |
| --- | --- |
| Find an app or input | Keep favourites in a dock without sponsored rows. Hold OK to edit favourites. |
| Resume a show | See progress from configured integrations such as Jellyfin, Stremio, Nuvio and AIOStreams. |
| Pick where to watch | Open a title directly where supported. Some apps only support search or opening the app. |
| Search from the sofa | Scan the private QR code and use your phone keyboard, swipe pad or volume controls. |

The launcher does not remove ads inside apps. Streaming services, accounts and media are separate.

## Already installed?

[Pair your phone](docs/INSTALL.md#phone-remote) · [Report compatibility](https://github.com/avinavrawal/vidaa-clean-home-plus/issues/new?template=compatibility.yml) · [Return to stock Home](docs/RECOVERY.md)

## Help keep it free

I started working on this because switching inputs and finding an app on our family TV should be easy. If it helped in your home, [support my work through GitHub Sponsors](DONATE.md). Every feature is free. You can also star the repo or share a [compatibility report](https://github.com/avinavrawal/vidaa-clean-home-plus/issues/new?template=compatibility.yml).

## For contributors

Run `bash tests/check.sh` with Bash and Node.js to check the public files, demos and installer guards offline. See [porting notes](docs/PORTING.md), [privacy](docs/PRIVACY.md) and [security](docs/SECURITY.md) before sharing a report.

This is a noncommercial community fork of [nineodernein/hisense-vidaa-clean-home](https://github.com/nineodernein/hisense-vidaa-clean-home), built on [alvidaa](https://github.com/carteakey/alvidaa) and [Free My TV](https://github.com/felipericardo/tv-launcher). Covered contributions use [PolyForm Noncommercial 1.0.0](LICENSE). Retain all [notices](NOTICE.md), [credits](CREDITS.md) and applicable MIT licences. See [licence scope](LICENSE-SCOPE.md). No warranty or affiliation with Hisense, Toshiba, VIDAA or app providers.
