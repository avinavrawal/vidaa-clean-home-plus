# VIDAA Clean Home Plus

Put your favourite apps, HDMI inputs and unfinished shows on one screen. Use your phone to search instead of clicking through an on-screen keyboard.

**[Download the offline demo](https://github.com/avinavrawal/vidaa-clean-home-plus/archive/refs/heads/main.zip)** · [Check your TV](docs/COMPATIBILITY.md) · [Setup guide](docs/INSTALL.md) · [♥ Support the project](DONATE.md)

![Illustration of the Clean Home Plus app dock, playback progress and phone keyboard](docs/preview.jpg)

*Illustration with fictional media. The layout, icons and available rows depend on your TV and apps.*

## Try it on your computer

1. Download the ZIP above and extract the entire folder.
2. Double-click **preview.html**. Use ← and → to move through apps, or ↑ and ↓ to change the featured title.
3. Choose **Try the remote**. Swipe, press Home or type a search. The demo shows the action without sending anything to a TV.

No account, API key or installation needed. The demos use sample data and run separately. Open the files directly from disk in a desktop browser.

## What changes on the TV?

| Everyday task | Clean Home Plus |
| --- | --- |
| Find an app or input | Keep favourites in a dock without sponsored rows. Hold OK to edit favourites. |
| Resume a show | See progress from configured integrations such as Jellyfin, Stremio, Nuvio and AIOStreams. |
| Pick where to watch | Open a title directly where supported. Some apps only support search or opening the app. |
| Search from the sofa | Scan the private QR code and use your phone keyboard, swipe pad or volume controls. |

The launcher does not remove ads inside apps. Streaming services, accounts and media are separate.

## Can I install it?

> [!WARNING]
> **TV installation is experimental.** It requires existing authorised root access, a private launcher bundle built for your firmware and an independent recovery plan. A bad install can leave Home unusable or damage your TV. The ZIP contains source and demos. It cannot prepare a stock TV by itself.

- **New to VIDAA?** Start with [compatibility](docs/COMPATIBILITY.md). You can [request a model review](https://github.com/avinavrawal/vidaa-clean-home-plus/issues/new?template=compatibility.yml) without modifying anything.
- **Already have a matching private build?** Read the [risks](docs/RISKS.md) and [recovery checklist](docs/RECOVERY.md), then follow the [setup guide](docs/INSTALL.md).
- **Already installed?** See [phone pairing and troubleshooting](docs/INSTALL.md#phone-remote) or [recovery](docs/RECOVERY.md).

## Help keep it free

I started working on this because switching inputs and finding an app on our family TV should be easy. If it helped in your home, [support my work through GitHub Sponsors](DONATE.md). Every feature is free. You can also star the repo or share a [compatibility report](https://github.com/avinavrawal/vidaa-clean-home-plus/issues/new?template=compatibility.yml).

## For contributors

Run `bash tests/check.sh` with Bash and Node.js to check the public files, demos, private builder and installer guards offline. See the [private build guide](docs/PORTING.md#offline-private-build) for the builder’s inputs and limits. See [porting notes](docs/PORTING.md), [privacy](docs/PRIVACY.md) and [security](docs/SECURITY.md) before sharing a report.

This is a noncommercial community fork of [nineodernein/hisense-vidaa-clean-home](https://github.com/nineodernein/hisense-vidaa-clean-home), built on [alvidaa](https://github.com/carteakey/alvidaa) and [Free My TV](https://github.com/felipericardo/tv-launcher). Covered contributions use [PolyForm Noncommercial 1.0.0](LICENSE). Retain all [notices](NOTICE.md), [credits](CREDITS.md) and applicable MIT licences. See [licence scope](LICENSE-SCOPE.md). No warranty or affiliation with Hisense, Toshiba, VIDAA or app providers.
