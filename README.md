# VIDAA Clean Home Plus

A faster, ad-free home screen for Hisense VIDAA TVs, with a cross-app
"continue watching" row, a "where to watch" picker that opens titles directly,
and a phone remote you can actually type with.

This is a **noncommercial community fork** of
[nineodernein/hisense-vidaa-clean-home](https://github.com/nineodernein/hisense-vidaa-clean-home)
(itself built on the MIT projects [alvidaa](https://github.com/carteakey/alvidaa)
and [Free My TV](https://github.com/felipericardo/tv-launcher)). It adds a phone
remote, continue-watching across apps, the streaming picker, and performance
work. **Everything here is free. There is no paid version** — the upstream
license is noncommercial (see [License](#license)). If it saves you from the
stock VIDAA home screen, a tip is appreciated — see **[DONATE.md](DONATE.md)**.

> ⚠️ **Read [docs/RISKS.md](docs/RISKS.md) before you touch your TV.** This
> replaces part of the TV's software. It needs root access you must obtain
> yourself, it can brick a TV if your model/firmware differs, and it may void
> your warranty. No warranty is provided. Not affiliated with or endorsed by
> Hisense or VIDAA.

![Custom VIDAA home screen with a floating app dock](docs/preview.jpg)
<!-- Add your own screenshot as docs/preview.jpg. Do not ship third-party icon
     packs or wallpaper videos; the default build uses the TV's cached icons. -->

## What you get

- **A clean, fast home screen** — your real installed apps, HDMI inputs and TV
  settings, no sponsored rows or ads. Long-press OK to reorder/remove favorites.
- **Continue watching across apps** — in-progress titles from Stremio, Nuvio,
  AIOStreams and Jellyfin in one row, with accurate per-episode time left.
- **"Where to watch" picker** — pick a recommendation and choose where it opens;
  it launches the title **directly** in Stremio/Nuvio/AIOStreams/Jellyfin (and
  opens YouTube or a provider app to search where no direct link exists).
- **Trending + "My list"** rows (TMDB trending; optional Trakt watchlist).
- **A phone remote** (`remote/`) styled like the home screen: swipe trackpad,
  volume, **typing that works in any app including YouTube**, voice via your
  phone's own keyboard mic, and "Add to Home Screen" to pin it like an app.

## What is NOT in this repo (and why)

To keep this a defensible, legal release, it deliberately does **not** include:

- **The root method / any exploit.** You get root access yourself — see
  [docs/INSTALL.md](docs/INSTALL.md#1-prerequisites). We link, we don't ship it.
- **Hisense's launcher bundle or any TV firmware.** You build the launcher
  against *your own* TV's bundle; we ship only our overlay source.
- **The streaming apps** (Stremio, Nuvio, AIOStreams, Jellyfin/Moonfin). Install
  those yourself from their official sources; this just makes a nice home for them.
- **Any API keys.** Bring your own free TMDB/Trakt keys — see
  [config.example.js](config.example.js).

## Install

See **[docs/INSTALL.md](docs/INSTALL.md)**. In short:

1. Get root SSH access to your own TV (link in the install guide).
2. Add your free TMDB key to `config.js` and build a launcher bundle for your TV.
3. `TV_HOST=... SSH_KEY=... CANDIDATE=... ./scripts/deploy.sh`
4. Roll back any time with `./scripts/uninstall.sh`.

Reference-tested on a 55M650ME (firmware V0000.09.09C.P0930). Other models need
the per-device integration step described in the install guide — the swap script
**fails closed** if your stock bundle hash doesn't match, so it won't blindly
overwrite the wrong file.

## Repo layout

| Path | What |
|------|------|
| `launcher/` | The home-screen overlay (DOM/CSS, built on `AlvidaaFreeMyTV`). |
| `server/ctrl.js` | Control server: phone remote, continue-watching aggregator. |
| `remote/` | The phone remote web app (PWA) the server serves. |
| `scripts/` | `deploy.sh`, `uninstall.sh`, and the TV-side `swap.sh`/`ctrl.sh`. |
| `config.example.js` | Template for your own TMDB/Trakt keys. |
| `docs/` | Install, risks, compatibility, recovery, privacy, porting. |
| `LICENSE*`, `CREDITS.md`, `NOTICE.md` | Full license + attribution — keep them. |

## License

The maintainer contributions are **PolyForm Noncommercial 1.0.0** (see
[LICENSE](LICENSE) and [LICENSE-SCOPE.md](LICENSE-SCOPE.md)),
with upstream MIT portions from alvidaa, Free My TV and metal-fx retaining their
notices (root `LICENSE.*`). **Personal, hobby and other noncommercial use is
permitted; selling this or a product built from it is not** without the
copyright holders' permission. Keep every notice if you redistribute. See
[CREDITS.md](CREDITS.md). If you are forking from nineodernein's project,
consider contributing improvements back upstream too.
