/*
 * config.example.js — copy to config.js and fill in your own keys.
 *
 * These values are injected into the launcher bundle at build time as
 * `OwnerVeilConfig` (recommendations/metadata) and `OwnerAssetBase` (where the
 * launcher looks for tile icons). All keys are YOURS — get your own, free:
 *
 *   - tmdbKey       TMDB API read key (themoviedb.org → Settings → API). Powers
 *                   the trending rows, posters and the "where to watch" picker.
 *   - traktClientId Trakt application client id (trakt.tv/oauth/applications),
 *                   optional — enables the "My list" (watchlist) row and Trakt
 *                   continue-watching. Leave blank to skip Trakt entirely.
 *   - traktAccess   Trakt OAuth access token (filled in after you authorise on
 *   - traktRefresh  the TV via the device-code flow; leave blank to start).
 *
 * NEVER commit config.js — it is git-ignored. Only this template is tracked.
 */
window.OwnerVeilConfig = {
  tmdbKey: "",
  traktClientId: "",
  traktAccess: "",
  traktRefresh: ""
};

// Where the launcher loads tile icons from on the TV. The default matches the
// reference install; leave it unless you place icons elsewhere.
window.OwnerAssetBase = "file:///hisenseUI/static/vidaa-clean-home/";
