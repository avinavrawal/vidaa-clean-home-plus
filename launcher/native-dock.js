/* Veil-inspired native VIDAA home skin for Lane 3 (pure DOM/CSS, no canvas, no live blur).
 * Preserves vendor _V_M_, _V_SDK_, Inputs, Settings, DRM, and long-OK favorite actions. */
(function (root) {
  "use strict";
  var make = root.AlvidaaFreeMyTV;
  var asset = root.OwnerAssetBase || "file:///hisenseUI/static/vidaa-clean-home/";
  var preferred = [
    /stremio/i, /netflix/i, /prime|amazon/i, /youtube/i, /jiohotstar|hotstar|disney/i,
    /jellyfin/i, /nuvio/i, /magenta/i, /rtl|tvnow/i, /ard|das erste/i, /^zdf/i
  ];

  var THEMES = [
    { id: "veil",    name: "Veil",    bg: "#15171C", bgRgb: "21,23,28",  accent: "#D9FF6B", sheet: "#282A30" },
    { id: "aurora",  name: "Aurora",  bg: "#0E1621", bgRgb: "14,22,33",  accent: "#5EF0C2", sheet: "#212A36" },
    { id: "ember",   name: "Ember",   bg: "#1B1411", bgRgb: "27,20,17",  accent: "#FFA45C", sheet: "#2E2623" },
    { id: "haze",    name: "Haze",    bg: "#17131F", bgRgb: "23,19,31",  accent: "#C9B8FF", sheet: "#2A2633" },
    { id: "glacier", name: "Glacier", bg: "#0F1820", bgRgb: "15,24,32",  accent: "#8FD3FF", sheet: "#222C34" },
    { id: "bloom",   name: "Bloom",   bg: "#1D1217", bgRgb: "29,18,23",  accent: "#FF8FB1", sheet: "#30242A" },
    { id: "mono",    name: "Mono",    bg: "#121212", bgRgb: "18,18,18",  accent: "#F4F5F7", sheet: "#262626" },
    { id: "gilded",  name: "Gilded",  bg: "#0F1116", bgRgb: "15,17,22",  accent: "#F2C94C", sheet: "#23252A" }
  ];
  var ART_PALETTE = ["#D9FF6B", "#5EF0C2", "#FFA45C", "#C9B8FF", "#8FD3FF", "#FF8FB1", "#F2C94C"];

  function appDisplayName(app) {
    var n = app.appName || "";
    if (String(app.appId) === String((root.CleanHomeConfig || {}).storeAppId || "")) return "App Store";
    if (/rtl|tvnow/i.test(n)) return "RTL+";
    if (/ard|das erste/i.test(n)) return "ARD";
    if (/prime|amazon/i.test(n)) return "Prime Video";
    return n;
  }

  function appIconAsset(app) {
    var icons = (root.CleanHomeConfig && root.CleanHomeConfig.icons) || {};
    var n = String(app.appName || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    var file = icons[String(app.appId)] || icons["name_" + n] || null;
    return file ? (asset + file) : null;
  }

  function isKnownWideAsset(src) {
    return /\/(prime-video|youtube|stremio|jiohotstar|netflix|appstore|jellyfin|nuvio|aiostreams|browser|media|tv-channels|hoichoi|vidaa-kids|vod|vidaa-art|anyview|emanual)\.(png|jpg|jpeg|webp)$/i.test(String(src || ""));
  }

  function appColor(n) {
    return /netflix/i.test(n) ? "#8e1018"
      : /youtube/i.test(n) ? "#a51d24"
      : /prime|amazon/i.test(n) ? "#13364d"
      : /jiohotstar|hotstar|disney/i.test(n) ? "#101b42"
      : /stremio/i.test(n) ? "#4d2f87"
      : /jellyfin/i.test(n) ? "#34274f"
      : /nuvio/i.test(n) ? "#1f475e"
      : /magenta/i.test(n) ? "#8c155f"
      : /zdf/i.test(n) ? "#91420d"
      : /ard/i.test(n) ? "#153a77"
      : "#202b3b";
  }

  function themeById(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  function pickPaletteAccent(seed) {
    var h = 0, s = String(seed || "");
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
    return ART_PALETTE[h % ART_PALETTE.length];
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function formatDoneBy(minutes, nowMs) {
    if (!minutes || minutes <= 0) return "";
    var d = new Date(nowMs + minutes * 60000);
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function formatDuration(minutes) {
    if (!minutes || minutes <= 0) return "";
    if (minutes >= 60) {
      var h = Math.floor(minutes / 60), m = minutes % 60;
      return h + " h" + (m > 0 ? " " + m + " min" : "");
    }
    return minutes + " min";
  }

  function weatherKind(code) {
    if (code === 0) return "clear";
    if (code === 1 || code === 2) return "partly";
    if (code === 3) return "cloudy";
    if (code === 45 || code === 48) return "fog";
    if (code >= 51 && code <= 57) return "drizzle";
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    if (code >= 95) return "thunder";
    return "cloudy";
  }

  function weatherGlyph(w) {
    if (!w) return "";
    if (w.kind === "clear") return w.isDay ? "☀" : "☾";
    if (w.kind === "partly") return w.isDay ? "⛅" : "☾";
    if (w.kind === "cloudy") return "☁";
    if (w.kind === "fog") return "≋";
    if (w.kind === "drizzle" || w.kind === "rain") return "☂";
    if (w.kind === "snow") return "❄";
    if (w.kind === "thunder") return "⚡";
    return "☁";
  }

  // ---- Pure-JS QR Matrix Generator (Byte mode, Versions 2/3/4, ECC-L, mask 0) ----
  var QR = (function () {
    var EXP = new Array(256), LOG = new Array(256), v = 1;
    for (var i = 0; i < 256; i++) {
      EXP[i] = v;
      LOG[v] = i;
      v <<= 1;
      if (v & 256) v ^= 285;
    }
    LOG[0] = 0;
    function gfMul(a, b) { return a === 0 || b === 0 ? 0 : EXP[(LOG[a] + LOG[b]) % 255]; }
    function rsGen(deg) {
      var poly = [1];
      for (var i = 0; i < deg; i++) {
        var next = new Array(poly.length + 1);
        for (var k = 0; k < next.length; k++) next[k] = 0;
        for (var j = 0; j < poly.length; j++) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], EXP[i]);
        }
        poly = next;
      }
      return poly;
    }
    function rsEncode(data, ecCount) {
      var gen = rsGen(ecCount), res = data.slice();
      for (var i = 0; i < ecCount; i++) res.push(0);
      for (var j = 0; j < data.length; j++) {
        var factor = res[j];
        if (factor === 0) continue;
        for (var k = 0; k < gen.length; k++) res[j + k] ^= gfMul(gen[k], factor);
      }
      return res.slice(data.length);
    }
    var SPECS = [
      { ver: 2, size: 25, dataBytes: 34, ecBytes: 10, align: [6, 18] },
      { ver: 3, size: 29, dataBytes: 55, ecBytes: 15, align: [6, 22] },
      { ver: 4, size: 33, dataBytes: 80, ecBytes: 20, align: [6, 26] }
    ];
    function makeMatrix(text) {
      var bytes = [];
      for (var i = 0; i < text.length; i++) {
        var c = text.charCodeAt(i);
        if (c < 128) bytes.push(c);
        else bytes.push(63);
      }
      var spec = null;
      for (var s = 0; s < SPECS.length; s++) {
        if (bytes.length + 2 <= SPECS[s].dataBytes) { spec = SPECS[s]; break; }
      }
      if (!spec) return null;
      var bits = [];
      function pushBits(val, len) {
        for (var b = len - 1; b >= 0; b--) bits.push((val >> b) & 1);
      }
      pushBits(4, 4); // byte mode
      pushBits(bytes.length, 8);
      for (var j = 0; j < bytes.length; j++) pushBits(bytes[j], 8);
      var maxBits = spec.dataBytes * 8;
      for (var t = 0; t < 4 && bits.length < maxBits; t++) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);
      var pad = 0;
      while (bits.length < maxBits) { pushBits(pad % 2 === 0 ? 236 : 17, 8); pad++; }
      var cw = [];
      for (var k = 0; k < bits.length; k += 8) {
        var bVal = 0;
        for (var m = 0; m < 8; m++) bVal = (bVal << 1) | bits[k + m];
        cw.push(bVal);
      }
      var ec = rsEncode(cw, spec.ecBytes);
      var allBits = [];
      function pushCW(arr) {
        for (var x = 0; x < arr.length; x++) {
          for (var bit = 7; bit >= 0; bit--) allBits.push((arr[x] >> bit) & 1);
        }
      }
      pushCW(cw); pushCW(ec);
      var N = spec.size, mod = [], res = [];
      for (var r = 0; r < N; r++) { mod.push(new Array(N)); res.push(new Array(N)); }
      function setMod(r, c, v) { if (r >= 0 && r < N && c >= 0 && c < N) { mod[r][c] = v ? 1 : 0; res[r][c] = 1; } }
      function finder(r0, c0) {
        for (var dr = -1; dr <= 7; dr++) for (var dc = -1; dc <= 7; dc++) {
          var r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= N || c < 0 || c >= N) continue;
          var on = (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setMod(r, c, on ? 1 : 0);
        }
      }
      finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
      var ap = spec.align[1];
      for (var ar = -2; ar <= 2; ar++) for (var ac = -2; ac <= 2; ac++) {
        setMod(ap + ar, ap + ac, (Math.abs(ar) === 2 || Math.abs(ac) === 2 || (ar === 0 && ac === 0)) ? 1 : 0);
      }
      for (var p = 8; p < N - 8; p++) {
        if (!res[6][p]) setMod(6, p, p % 2 === 0 ? 1 : 0);
        if (!res[p][6]) setMod(p, 6, p % 2 === 0 ? 1 : 0);
      }
      setMod(N - 8, 8, 1); // dark module
      // Format info for EC=L(01), mask=0(000) -> 0x77c4 (MSB first: 111011111000100)
      var fmt = 0x77c4;
      for (var f = 0; f < 15; f++) {
        var bitV = (fmt >> (14 - f)) & 1;
        if (f < 6) setMod(8, f, bitV);
        else if (f < 8) setMod(8, f + 1, bitV);
        else setMod(14 - f, 8, bitV);
        if (f < 8) setMod(N - 1 - f, 8, bitV);
        else setMod(8, N - 15 + f, bitV);
      }
      // Place data bits (zigzag, mask 0: (r + c) % 2 === 0)
      var bi = 0, dir = -1, col = N - 1;
      while (col > 0) {
        if (col === 6) col--;
        for (var step = 0; step < N; step++) {
          var row = dir === -1 ? (N - 1 - step) : step;
          for (var dx = 0; dx < 2; dx++) {
            var cc = col - dx;
            if (res[row][cc]) continue;
            var dBit = bi < allBits.length ? allBits[bi++] : 0;
            if ((row + cc) % 2 === 0) dBit ^= 1;
            mod[row][cc] = dBit;
          }
        }
        col -= 2;
        dir = -dir;
      }
      return mod;
    }
    return { encode: makeMatrix };
  })();

  function httpJson(method, url, headers, body, cb) {
    if (typeof root.XMLHttpRequest === "function") {
      try {
        var xhr = new root.XMLHttpRequest();
        xhr.open(method, url, true);
        if (headers) {
          Object.keys(headers).forEach(function (k) { xhr.setRequestHeader(k, headers[k]); });
        }
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;
          var parsed = null;
          try { parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null; } catch (_) {}
          cb(xhr.status || 0, parsed);
        };
        xhr.onerror = function () { cb(0, null); };
        xhr.send(body || null);
        return;
      } catch (_) {}
    }
    if (typeof root.fetch === "function") {
      try {
        root.fetch(url, { method: method, headers: headers || {}, body: body || undefined })
          .then(function (r) { return r.json().then(function (d) { cb(r.status, d); }).catch(function () { cb(r.status, null); }); })
          .catch(function () { cb(0, null); });
        return;
      } catch (_) {}
    }
    cb(0, null);
  }

  function injectStyles() {
    if (!root.document || !root.document.head || !root.document.createElement) return;
    if (root.document.getElementById("veil-native-css")) return;
    var style = root.document.createElement("style");
    style.id = "veil-native-css";
    style.type = "text/css";
    style.textContent =
      ".veil-stage{transform-origin:center center}" +
      ".veil-bd{transition:opacity 520ms ease}" +
      ".veil-pill{transition:transform 150ms ease-out,background-color 150ms ease-out,color 150ms ease-out}" +
      ".veil-tile{transition:transform 160ms ease-out}" +
      ".veil-card{transition:transform 180ms cubic-bezier(.2,.8,.2,1),opacity 180ms ease-out,border-color 120ms ease-out;will-change:transform;backface-visibility:hidden}" +
      ".veil-card-on{box-shadow:0 18px 40px rgba(0,0,0,0.55)}" +
      ".veil-track{transition:transform 220ms cubic-bezier(.2,.8,.2,1);will-change:transform}" +
      ".veil-fade{transition:opacity 200ms ease}" +
      ".veil-accent{transition:color 900ms ease,background-color 900ms ease}";
    root.document.head.appendChild(style);
  }

  root.AlvidaaFreeMyTV = function (sdk) {
    var c = make(sdk);
    var originalStart = c.methods.start;
    var originalStop = c.methods.stop;
    var originalSave = c.methods.save;
    var originalData = c.data;
    var k = sdk.key.KEYMAP;

    c.data = function () {
      var d = originalData.call(this);
      var p = {};
      try { p = sdk.storage.get("owner.nativeDesign") || {}; } catch (_) {}
      if (typeof p === "string") try { p = JSON.parse(p); } catch (_) { p = {}; }
      var cfg = root.OwnerVeilConfig || {};
      d.motion = p.motion !== false;
      d.videoEnabled = p.video !== false;
      d.artColors = p.artColors !== undefined ? !!p.artColors : (cfg.artColors !== false);
      d.themeId = p.themeId || "veil";
      d.weatherCity = p.weatherCity || cfg.weatherCity || "Delhi";
      d.weatherLat = p.weatherLat != null ? p.weatherLat : (cfg.weatherLat != null ? cfg.weatherLat : 28.6139);
      d.weatherLon = p.weatherLon != null ? p.weatherLon : (cfg.weatherLon != null ? cfg.weatherLon : 77.2090);
      d.traktClientId = p.traktClientId || cfg.traktClientId || "";
      d.traktAccess = p.traktAccess || "";
      d.traktRefresh = p.traktRefresh || "";
      d.traktExpires = p.traktExpires || 0;
      d.videoPlaying = false;
      d.videoError = "";
      d.mediaRevision = 0;
      d.tileArt = {};
      d.appIndex = 0;
      d.watchIndex = 0;
      d.watchItems = [];
      d.rows = [];
      d.rowIdx = 0;
      d.picker = null;
      d.remoteQr = "";
      d.heroIndex = 0;
      d.heroBdA = "";
      d.heroBdB = "";
      d.heroBdActive = "a";
      d.heroLogos = {};
      d.heroAccent = null;
      d.weather = null;
      d.traktModal = null; // { userCode, verificationUrl, qrUrl, qrMatrix, deviceCode, interval, status }
      d.topIndex = 0;
      d.status = "";
      d.revision = "veil-native-v1";
      return d;
    };

    c.methods.shelf = function () {
      var cacheKey = (this.favorites !== null ? "F:" + this.favorites.join(",") : "D") + "|" +
        this.apps.map(function (a) { return a && a.appId; }).join(",");
      if (this._shelfKey === cacheKey && this._shelfVal) return this._shelfVal;
      var out;
      if (this.favorites !== null) {
        var byId = {};
        for (var i = 0; i < this.apps.length; i++) if (this.apps[i]) byId[String(this.apps[i].appId)] = this.apps[i];
        out = this.favorites.map(function (id) { return byId[id]; }).filter(Boolean);
      } else {
        var apps = this.apps, store = String((root.CleanHomeConfig || {}).storeAppId || ""), seen = {}, ordered = [];
        preferred.map(function (re) {
          return apps.filter(function (a) { return re.test(a.appName); })[0];
        }).concat(apps).forEach(function (app) {
          if (!app) return;
          var id = String(app.appId);
          if (id === store || seen[id]) return;
          seen[id] = true;
          ordered.push(app);
        });
        out = ordered.slice(0, 12);
      }
      this._shelfKey = cacheKey;
      this._shelfVal = out;
      return out;
    };

    c.methods.save = function () {
      originalSave.call(this);
      try {
        sdk.storage.set("owner.nativeDesign", {
          motion: this.motion,
          video: this.videoEnabled,
          artColors: this.artColors,
          themeId: this.themeId,
          weatherCity: this.weatherCity,
          weatherLat: this.weatherLat,
          weatherLon: this.weatherLon,
          traktClientId: this.traktClientId,
          traktAccess: this.traktAccess,
          traktRefresh: this.traktRefresh,
          traktExpires: this.traktExpires
        });
      } catch (_) {}
    };

    var baseLocalIcon = c.methods.localIcon;
    c.methods.localIcon = function (app) {
      var r = baseLocalIcon ? baseLocalIcon.call(this, app) : "";
      if (r) return r;
      var cands = [app && app.img, app && app.presetImg, app && app.icon, app && app.appIcon, app && app.iconUrl, app && app.IconURL];
      for (var i = 0; i < cands.length; i++) if (typeof cands[i] === "string" && /^http:\/\/127\.0\.0\.1:\d+\//.test(cands[i])) return cands[i];
      var id = String((app && app.appId) || "");
      if (id === "nuvio-tv") return "http://127.0.0.1:8098/assets/images/largeIcon.png";
      if (id === "aiostreams-tv") return "http://127.0.0.1:8097/largeIcon.png";
      return "";
    };

    c.methods.tileArtwork = function (app) {
      var localAsset = appIconAsset(app);
      var src = localAsset || this.localIcon(app);
      if (!src) return null;
      var id = String(app.appId), cached = this.tileArt[id];
      if (cached && cached.src === src) return cached.ok ? cached : null;
      var initialWide = localAsset ? isKnownWideAsset(localAsset) : false;
      if (localAsset) {
        // Local assets in CleanHomeConfig.icons are bundled in static/; never hide them if Image() probe fails on Cobalt.
        return { src: src, wide: initialWide, ok: true };
      }
      var vm = this;
      function set(value) {
        if (typeof vm.$set === "function") vm.$set(vm.tileArt, id, value);
        else { vm.tileArt[id] = value; if (typeof vm.$forceUpdate === "function") vm.$forceUpdate(); }
      }
      if (typeof root.Image === "function") {
        var img = new root.Image();
        set({ src: src, wide: false, ok: false, loading: true });
        img.onload = function () {
          var width = Number(img.naturalWidth || img.width) || 0, height = Number(img.naturalHeight || img.height) || 0;
          var ok = width >= 32 && height >= 32;
          var wide = width >= 300 && height >= 168 && (width / height) >= 1.55;
          set({ src: src, width: width, height: height, wide: wide, ok: ok, loading: false });
        };
        img.onerror = function () { set({ src: src, wide: false, ok: false, loading: false }); };
        img.src = src;
      }
      return null;
    };

    c.methods.tab = function () {
      return this.view === "inputs" ? 1 : ["tv", "prefs", "about", "backgrounds", "savers"].indexOf(this.view) >= 0 ? 2 : 0;
    };

    c.methods.watchRowList = function () {
      var r = this.rows && this.rows[this.rowIdx];
      return r ? r.items.slice() : this.watchItems.slice();
    };

    c.methods.list = function () {
      if (this.view === "inputs") return this.sources;
      if (this.view === "apps" || this.view === "edit") return this.apps;
      if (this.view === "tv") return ["TV Settings", "All Apps", "Home Settings", "Refresh Watchlist", "Screen Saver", "Wallpaper"];
      if (this.view === "backgrounds" || this.view === "savers") {
        var current = root.OwnerMedia.selected(this.view === "savers" ? "saver" : "home").id;
        var choices = root.OwnerMedia.list().map(function (item) { return (item.id === current ? "✓ " : "") + item.label; });
        return this.view === "savers" ? ["Start Now"].concat(choices) : choices;
      }
      if (this.view === "prefs") {
        var th = themeById(this.themeId);
        return [
          "Theme: " + th.name,
          "Artwork Colors: " + (this.artColors ? "On" : "Off"),
          "Motion: " + (this.motion ? "On" : "Off"),
          "Choose Favorites",
          "Arrange Favorites",
          "Video Wallpaper: " + (this.videoEnabled ? "On" : "Off"),
          "Back"
        ];
      }
      if (this.view === "about") return ["Back"];
      if (this.zone === "watch") return this.watchRowList();
      return this.shelf();
    };

    c.methods.routeFocus = function () {
      var q = (this.$route && this.$route.query) || {};
      if (q.focusArea === "input" || Number(q.value) === k.SOURCE ||
          (sdk.apc.CMDMETHOD.KEY_INPUT_START != null && q.startLauncherFrom === sdk.apc.CMDMETHOD.KEY_INPUT_START)) {
        this.show("inputs");
      } else {
        this.view = "home";
        this.zone = "shelf";
        this.index = this.appIndex || 0;
        this.moving = false;
        this.clamp();
      }
    };

    c.methods.clamp = function () {
      var count = this.zone === "top" ? 4 : this.list().length;
      this.index = Math.max(0, Math.min(this.index, count - 1));
    };

    c.methods.show = function (view) {
      if (this.view === "home" && this.zone === "shelf") this.appIndex = this.index;
      if (this.view === "home" && this.zone === "watch") this.watchIndex = this.index;
      this.view = view;
      this.zone = "shelf";
      this.index = view === "home" ? this.appIndex : 0;
      this.moving = false;
      this.clamp();
    };

    c.methods.armSaver = function () {
      if (!this._running || !sdk.router.isCurrentPathEqualTo("/Launcher")) return;
      var vm = this;
      try {
        sdk.message.emit("n2o://screen-saver/art-start-screensaver", {
          beforeStart: function () { return vm._running && sdk.router.isCurrentPathEqualTo("/Launcher"); }
        });
      } catch (_) {}
    };

    c.methods.startVideo = function () {
      if (!this._running || !this.videoEnabled || !sdk.router.isCurrentPathEqualTo("/Launcher") || (root.document && root.document.hidden)) return;
      var homeMedia = root.OwnerMedia && root.OwnerMedia.selected("home");
      if (!homeMedia || !homeMedia.video) {
        if (this._video) this._video.stop();
        this._video = null;
        this.videoPlaying = false;
        return;
      }
      var vm = this;
      if (!this._video) this._video = root.OwnerVideo("home", function (s) { vm.videoPlaying = s.playing; vm.videoError = s.error || ""; });
      this._video.start();
    };

    c.methods.preloadImage = function (url, onReady) {
      if (!url) { if (onReady) onReady(); return; }
      this._imgReady = this._imgReady || {};
      this._bdPreload = this._bdPreload || {};
      if (this._imgReady[url]) { if (onReady) onReady(); return; }
      if (typeof root.Image !== "function") {
        this._imgReady[url] = true;
        if (onReady) onReady();
        return;
      }
      var vm = this, done = false;
      function finish() {
        if (done) return;
        done = true;
        vm._imgReady[url] = true;
        if (onReady) onReady();
      }
      var img = this._bdPreload[url];
      if (!img) {
        img = new root.Image();
        this._bdPreload[url] = img;
        img.onload = finish;
        img.onerror = finish;
        img.src = url;
      } else if (img.complete) {
        finish();
        return;
      } else {
        var prevLoad = img.onload;
        img.onload = function () { if (prevLoad) prevLoad(); finish(); };
        var prevErr = img.onerror;
        img.onerror = function () { if (prevErr) prevErr(); finish(); };
      }
      if (onReady) setTimeout(finish, 850);
    };

    c.methods.preloadWatchList = function (items) {
      var vm = this;
      (items || []).forEach(function (it, idx) {
        if (!it) return;
        setTimeout(function () {
          if (it.thumb) vm.preloadImage(it.thumb);
          if (it.backdrop) vm.preloadImage(it.backdrop);
        }, idx < 2 ? 0 : idx * 140);
      });
    };

    c.methods.setHeroItem = function (idx) {
      if (!this.watchItems.length) return;
      var bounded = Math.max(0, Math.min(idx, this.watchItems.length - 1));
      var item = this.watchItems[bounded];
      if (!item) return;
      var vm = this, token = (this._heroToken = (this._heroToken || 0) + 1);
      function commit() {
        if (vm._heroToken !== token) return;
        vm.heroIndex = bounded;
        var curUrl = vm.heroBdActive === "a" ? vm.heroBdA : vm.heroBdB;
        if (item.backdrop && item.backdrop !== curUrl) {
          if (vm.heroBdActive === "a") { vm.heroBdB = item.backdrop; vm.heroBdActive = "b"; }
          else { vm.heroBdA = item.backdrop; vm.heroBdActive = "a"; }
        }
        vm.updateHeroAccent(item);
      }
      if (item.backdrop) this.preloadImage(item.backdrop, commit);
      else commit();
    };

    c.methods.updateHeroAccent = function (item) {
      if (!this.artColors || !item) { this.heroAccent = null; return; }
      var vm = this;
      var src = item.thumb || item.backdrop;
      if (!src || !root.document || !root.document.createElement || typeof root.Image !== "function") {
        this.heroAccent = pickPaletteAccent(item.key || item.title);
        return;
      }
      this.heroAccent = pickPaletteAccent(item.key || item.title);
      try {
        var img = new root.Image();
        img.crossOrigin = "anonymous";
        img.onload = function () {
          try {
            var cv = root.document.createElement("canvas");
            if (!cv || !cv.getContext) return;
            cv.width = 24; cv.height = 14;
            var ctx = cv.getContext("2d");
            if (!ctx) return;
            ctx.drawImage(img, 0, 0, 24, 14);
            var px = ctx.getImageData(0, 0, 24, 14).data;
            var rs = 0, gs = 0, bs = 0, cnt = 0;
            for (var i = 0; i < px.length; i += 4) {
              var r = px[i], g = px[i + 1], b = px[i + 2];
              var max = Math.max(r, g, b), min = Math.min(r, g, b);
              if (max < 45 || max - min < 28) continue;
              rs += r; gs += g; bs += b; cnt++;
            }
            if (cnt > 4) {
              var ar = rs / cnt, ag = gs / cnt, ab = bs / cnt;
              var mx = Math.max(ar, ag, ab, 1);
              var boost = 235 / mx;
              ar = Math.min(255, Math.round(ar * boost));
              ag = Math.min(255, Math.round(ag * boost));
              ab = Math.min(255, Math.round(ab * boost));
              if (vm.watchItems[vm.heroIndex] && vm.watchItems[vm.heroIndex].key === item.key) {
                vm.heroAccent = "rgb(" + ar + "," + ag + "," + ab + ")";
              }
            }
          } catch (_) {}
        };
        img.src = src;
      } catch (_) {}
    };

    c.methods.fetchWeather = function () {
      var vm = this;
      var url = "https://api.open-meteo.com/v1/forecast?latitude=" + encodeURIComponent(String(this.weatherLat)) +
        "&longitude=" + encodeURIComponent(String(this.weatherLon)) +
        "&current=temperature_2m,weather_code,is_day&temperature_unit=celsius";
      httpJson("GET", url, null, null, function (code, data) {
        if (code === 200 && data && data.current) {
          vm.weather = {
            tempC: Math.round(Number(data.current.temperature_2m)),
            kind: weatherKind(Number(data.current.weather_code)),
            isDay: Number(data.current.is_day) === 1
          };
        }
      });
    };

    c.methods.enrichTmdb = function (item) {
      var cfg = root.OwnerVeilConfig || {}, key = cfg.tmdbKey || "";
      if (!key || !item) return;
      var vm = this;
      if (!item.tmdbId && item.imdbId && /^tt\d+/.test(item.imdbId)) {
        var findUrl = "https://api.themoviedb.org/3/find/" + encodeURIComponent(item.imdbId) +
          "?api_key=" + encodeURIComponent(key) + "&external_source=imdb_id";
        httpJson("GET", findUrl, null, null, function (code, res) {
          if (code !== 200 || !res) return;
          var hit = (res.movie_results && res.movie_results[0]) || (res.tv_results && res.tv_results[0]);
          if (hit && hit.id) {
            item.tmdbId = hit.id;
            item.mediaType = res.tv_results && res.tv_results[0] ? "tv" : "movie";
            vm.enrichTmdb(item);
          }
        });
        return;
      }
      if (!item.tmdbId) return;
      var type = item.mediaType === "tv" ? "tv" : "movie";
      var url = "https://api.themoviedb.org/3/" + type + "/" + item.tmdbId +
        "?api_key=" + encodeURIComponent(key) + "&append_to_response=images&include_image_language=en,null";
      httpJson("GET", url, null, null, function (code, j) {
        if (code !== 200 || !j) return;
        if (j.backdrop_path && !item.backdrop) {
          item.backdrop = "https://image.tmdb.org/t/p/original" + j.backdrop_path;
          item.thumb = "https://image.tmdb.org/t/p/w500" + j.backdrop_path;
        }
        if (j.runtime && !item.runtime) item.runtime = Number(j.runtime);
        if (j.episode_run_time && j.episode_run_time.length && !item.runtime) item.runtime = Number(j.episode_run_time[0]);
        var logos = j.images && j.images.logos;
        if (logos && logos.length) {
          var best = null, bestScore = -1;
          for (var pass = 0; pass < 2 && !best; pass++) {
            for (var i = 0; i < logos.length; i++) {
              var l = logos[i];
              if (!l.file_path || !/\.png$/i.test(l.file_path)) continue;
              if (pass === 0 && l.iso_639_1 !== "en") continue;
              var sc = (l.vote_average || 0) + (l.vote_count || 0) * 0.01;
              if (sc > bestScore) { bestScore = sc; best = l.file_path; }
            }
          }
          if (best) {
            var logoUrl = "https://image.tmdb.org/t/p/w500" + best;
            vm.preloadImage(logoUrl, function () {
              if (typeof vm.$set === "function") vm.$set(vm.heroLogos, item.key, logoUrl);
              else vm.heroLogos[item.key] = logoUrl;
            });
          }
        }
        if (vm.watchItems[vm.heroIndex] && vm.watchItems[vm.heroIndex].key === item.key) vm.setHeroItem(vm.heroIndex);
      });
    };

    function mapStremioEntries(items) {
      return (items || []).filter(function (it) {
        return it && ((it.state && it.state.timeOffset > 0 && !it.removed) || it.itemId);
      }).sort(function (a, b) {
        return (b._mtime || 0) - (a._mtime || 0);
      }).slice(0, 12).map(function (it) {
        var st = it.state || {};
        var offset = it.timeOffset != null ? Number(it.timeOffset) : Number(st.timeOffset || 0);
        var dur = it.duration != null ? Number(it.duration) : Number(st.duration || 0);
        // Stremio keeps positions in milliseconds; a "duration" above 6 hours means ms.
        if (dur > 6 * 3600) { dur = dur / 1000; offset = offset / 1000; }
        var type = it.type || "movie";
        var isEp = type === "series" || type === "tv";
        var src = it.source || "stremio";
        var itemId = it._id || it.id || it.itemId;
        var videoId = it.videoId || st.video_id || null;
        var streamUrl = it.streamUrl || st.streamUrl || null;
        var pct = dur > 0 ? Math.max(0.02, Math.min(0.99, offset / dur)) : (offset > 0 ? 0.05 : 0);
        var leftSec = dur > 0 ? Math.max(0, dur - offset) : 0;
        var leftMin = leftSec > 0 ? Math.max(1, Math.round(leftSec / 60)) : (isEp ? 30 : 60);
        var se = isEp && videoId ? /:(\d+):(\d+)$/.exec(String(videoId)) : null;
        var defSub = se ? ("Season " + Number(se[1]) + " · Episode " + Number(se[2]))
          : (it.year ? String(it.year) + " · Film" : "Resume");
        if (it.sub && /^tt\d+|\d+ · \d+$/.test(String(it.sub))) it.sub = defSub;
        return {
          key: src + ":" + itemId,
          source: src,
          launchAppId: it.launchAppId || (src === "jellyfin" ? "jellyfin-moonfin" : ""),
          kind: "media",
          eyebrow: src === "jellyfin" ? "JELLYFIN · CONTINUE" : "STREMIO · CONTINUE",
          mediaType: isEp ? "tv" : "movie",
          tmdbId: it.tmdbId || null,
          imdbId: it.imdb_id || (/^tt\d+/.test(String(itemId || "")) ? String(itemId).split(":")[0] : null),
          title: it.name || it.title || "Continue Watching",
          sub: it.sub || defSub,
          heroLine: it.heroLine || (it.sub || defSub),
          progress: pct,
          minutesLeft: leftMin,
          remainingLine: formatDuration(leftMin) + " left",
          backdrop: it.backdrop || (it.posterShape === "landscape" && it.poster ? it.poster : ""),
          thumb: it.backdrop || it.poster || "",
          posterArt: !it.backdrop && !!it.poster,
          _stremioId: itemId,
          _stremioVideoId: videoId,
          _stremioStream: streamUrl,
          _stremioOffset: offset,
          _stremioType: isEp ? "series" : "movie",
          _mtime: it._mtime || 0
        };
      });
    }

    // Fetch merged Stremio + Jellyfin Continue Watching directly from local daemon API
    c.methods.fetchStremioLibrary = function (cb) {
      httpJson("GET", "http://127.0.0.1:11471/api/playback?t=" + Date.now(), null, null, function (code, data) {
        if (code === 200 && data && Array.isArray(data.items)) {
          cb(mapStremioEntries(data.items));
          return;
        }
        cb([]);
      });
    };

    // Trakt disabled (direct Stremio + Jellyfin APIs replace Trakt)
    c.methods.fetchTraktEnvContinue = function (cb) { cb([]); };

    // Cache last-played stream info for direct resume
    c.methods.cacheStreamInfo = function (item) {
      if (!item || !item._stremioId) return;
      try {
        sdk.storage.set("owner.lastStream." + item._stremioId, JSON.stringify({
          itemId: item._stremioId,
          videoId: item._stremioVideoId,
          streamUrl: item._stremioStream,
          timeOffset: item._stremioOffset
        }));
      } catch (_) {}
    };

    // Get cached stream info for an item
    c.methods.getCachedStream = function (stremioId) {
      try {
        var raw = sdk.storage.get("owner.lastStream." + stremioId);
        return raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : null;
      } catch (_) { return null; }
    };

    c.methods.fetchWatchData = function () {
      var vm = this;
      this.fetchStremioLibrary(function (items) {
        items.forEach(function (it) { vm.cacheStreamInfo(it); });
        vm._stremioWatchItems = items;
        vm._traktEnvWatchItems = [];
        vm._fetchWatchDataInner();
      });
    };

    c.methods._mergeAndApplyWatch = function (list) {
      var merged = [], seen = {};
      function add(it) {
        if (!it) return;
        var dedup = it.key || (it.imdbId ? ("imdb:" + it.imdbId + (it._stremioVideoId || "")) : it.title);
        if (seen[dedup]) {
          var ex = seen[dedup];
          if ((it._mtime || 0) > (ex._mtime || 0)) Object.assign(ex, it);
          return;
        }
        seen[dedup] = it;
        merged.push(it);
      }
      (this._stremioWatchItems || []).forEach(add);
      (list || []).forEach(add);
      if (!merged.length) return false;
      merged.sort(function (a, b) { return (b._mtime || 0) - (a._mtime || 0); });
      this.watchItems = merged.slice(0, 12);
      this.preloadWatchList(this.watchItems);
      this.setHeroItem(0);
      var vm = this;
      this.watchItems.forEach(function (it) { if (it.tmdbId || it.imdbId) vm.enrichTmdb(it); });
      return true;
    };

    // Home rows: Continue watching (Stremio + Jellyfin + Trakt, which also covers
    // Nuvio and other Trakt-scrobbling apps; recommendations when empty), then
    // new-release movies and series with Indian titles first.
    c.methods._fetchWatchDataInner = function () {
      var vm = this;
      this.addNuvioFavorite();
      var appCw = [], appPending = true, trakt = null;
      function appDone(list) {
        if (!appPending) return;
        appCw = list; appPending = false;
        if (trakt) merge(trakt);
      }
      setTimeout(function () { appDone([]); }, 4000);
      httpJson("GET", "http://127.0.0.1:11471/api/app-cw?t=" + Date.now(), null, null, function (code, j) {
        appDone(code === 200 && j ? appCwItems(j) : []);
      });
      this.fetchTraktPlayback(function (tr) {
        trakt = tr || [];
        if (!appPending) merge(trakt);
      });
      function merge(tr) {
        var all = (vm._stremioWatchItems || []).concat(tr || [], appCw), seen = {}, out = [];
        all.sort(function (a, b) { return (b._mtime || 0) - (a._mtime || 0); });
        all.forEach(function (it) {
          if (!it) return;
          var dk = (it.source || "stremio") + ":" + (it.imdbId || it.key);
          if (seen[dk]) return;
          seen[dk] = true;
          if (it.imdbId) {
            if (!it.thumb || it.posterArt || !/background|backdrop|w780|w1280/.test(it.thumb)) {
              it.fallbackPoster = it.fallbackPoster || (it.posterArt ? it.thumb : "") || META_IMG + "poster/medium/" + it.imdbId + "/img";
              it.thumb = META_IMG + "background/medium/" + it.imdbId + "/img"; it.posterArt = false;
            }
            if (!it.backdrop) it.backdrop = META_IMG + "background/large/" + it.imdbId + "/img";
            if (!it.logo) it.logo = META_IMG + "logo/medium/" + it.imdbId + "/img";
          }
          out.push(it);
        });
        vm._cwAll = out.slice(0, 30);
        vm._hasCw = false;
        out.slice(0, 15).forEach(function (it) { if (!it.heroLine && (it.tmdbId || it.imdbId)) vm.enrichTmdb(it); });
        vm.updateContextRow(true);
        vm.loadTrending();
        vm.loadRecommendations();
        vm.loadNewReleases();
        vm.loadRemoteQr();
        vm.loadWatchlist();
        vm.checkCardArt(out.slice(0, 30));
      }
    };

    // First row follows the focused app tile: its Continue watching when it has
    // one, otherwise Trending.
    function appSources(app) {
      var n = String((app && (app.appName || app.name)) || "") + " " + String((app && app.appId) || "");
      if (/stremio|2568/i.test(n)) return ["stremio", "trakt"];
      if (/jellyfin|moonfin/i.test(n)) return ["jellyfin"];
      if (/nuvio/i.test(n)) return ["nuvio", "trakt"];
      if (/aiostreams/i.test(n)) return ["aiostreams"];
      return [];
    }
    function appCwItems(j) {
      var out = [], seenKey = {};
      ["nuvio", "aiostreams"].forEach(function (app) {
        (j[app] || []).forEach(function (p) {
          if (!p || !(p.durationMs > 0)) return;
          var isTv = p.type === "series", pct = Math.max(0.02, Math.min(0.99, p.positionMs / p.durationMs));
          var left = Math.max(1, Math.round((p.durationMs - p.positionMs) / 60000));
          var ep = isTv && p.season != null && p.episode != null ? ("Season " + p.season + " · Episode " + p.episode) : "";
          var id = p.imdbId || "";
          var ckey = app + ":" + (id || p.aioId);
          if (seenKey[ckey]) return;
          seenKey[ckey] = 1;
          var it = {
            key: ckey, kind: "media", source: app, eyebrow: "CONTINUE · " + (app === "nuvio" ? "NUVIO" : "AIOSTREAMS"),
            mediaType: isTv ? "tv" : "movie", imdbId: /^tt\d+$/.test(id) ? id : "", title: p.name || "Untitled",
            sub: ep || "Film", meta: ep + (ep && p.episodeTitle ? " · " + p.episodeTitle : ""), heroLine: "",
            progress: pct, minutesLeft: left, remainingLine: formatDuration(left) + " left",
            backdrop: p.backdrop || "", thumb: p.backdrop || p.poster || "", posterArt: !p.backdrop && !!p.poster,
            fallbackPoster: p.poster || "",
            _aioId: p.aioId || "", _stremioType: isTv ? "series" : "movie", _mtime: p.updatedAt || 0
          };
          out.push(it);
        });
      });
      return out;
    }
    // If a wide backdrop does not load, show the portrait poster in a narrow card.
    c.methods.checkCardArt = function (items) {
      var vm = this;
      if (typeof root.Image !== "function") return;
      this._artChecked = this._artChecked || {};
      items.forEach(function (it) {
        if (!it || it.posterArt || !it.thumb || !it.fallbackPoster || vm._artChecked[it.thumb]) return;
        vm._artChecked[it.thumb] = 1;
        var img = new root.Image();
        img.onerror = function () { it.thumb = it.fallbackPoster; it.posterArt = true; vm.rows = vm.rows.slice(); };
        img.onload = function () { if ((img.naturalWidth || 0) < (img.naturalHeight || 0)) img.onerror(); };
        img.src = it.thumb;
      });
    };
    c.methods.updateContextRow = function (force) {
      if (this.view !== "home") return;
      var app = this.zone === "shelf" ? this.shelf()[this.index] : this._ctxApp;
      if (this.zone !== "shelf" && !force) return;
      this._ctxApp = app || null;
      var src = appSources(app), all = this._cwAll || [];
      var seenIds = {};
      var items = src.length ? all.filter(function (it) {
        if (src.indexOf(it.source || "stremio") < 0) return false;
        var id = it.imdbId || it.key;
        if (seenIds[id]) return false;
        seenIds[id] = 1;
        return true;
      }) : [];
      var key = items.length ? "cw:" + String(app && app.appId) + ":" + items.length : "trend";
      if (!force && key === this._ctxKey) return;
      this._ctxKey = key;
      if (items.length) {
        this.setRow("cw", "Continue watching · " + (app.appName || "Stremio"), items);
      } else if (this._trending && this._trending.length) {
        this.setRow("cw", "Trending now", this._trending);
      } else if (this._recs && this._recs.length) {
        this.setRow("cw", "Popular right now", this._recs);
      }
    };
    c.watch = c.watch || {};
    c.watch.index = function () {
      var vm = this;
      if (this.zone !== "shelf" || this.view !== "home") return;
      clearTimeout(this._ctxTimer);
      this._ctxTimer = setTimeout(function () { vm.updateContextRow(); }, 220);
    };

    var TR_CACHE = "owner.trending.v1", TR_TTL = 3 * 3600 * 1000;
    c.methods.loadTrending = function () {
      var vm = this, key = (root.OwnerVeilConfig || {}).tmdbKey || "", cache = null;
      if (!key) return;
      try { cache = sdk.storage.get(TR_CACHE); if (typeof cache === "string") cache = JSON.parse(cache); } catch (_) { cache = null; }
      if (cache && Array.isArray(cache.items) && !this._trending) { this._trending = cache.items; this.updateContextRow(true); }
      if (cache && Date.now() - (cache.at || 0) < TR_TTL) return;
      var T = "https://api.themoviedb.org/3/", q = "api_key=" + encodeURIComponent(key);
      httpJson("GET", T + "trending/all/day?" + q, null, null, function (code, j) {
        var res = (code === 200 && j && j.results || []).filter(function (x) { return x && x.backdrop_path && (x.media_type === "movie" || x.media_type === "tv"); }).slice(0, 18);
        eachAsync(res, function (x, done) {
          httpJson("GET", T + x.media_type + "/" + x.id + "/external_ids?" + q, null, null, function (c3, e) {
            if (c3 !== 200 || !e || !/^tt\d+$/.test(e.imdb_id || "")) { done(null); return; }
            var isTv = x.media_type === "tv";
            var year = String(x.release_date || x.first_air_date || "").slice(0, 4);
            var lang = LANGS[x.original_language] || String(x.original_language || "").toUpperCase();
            var meta = [year, lang, x.vote_average ? "★ " + Number(x.vote_average).toFixed(1) : "", isTv ? "Series" : "Film"].filter(Boolean).join("   ·   ");
            var it = mkRec(e.imdb_id, isTv, x.title || x.name, isTv ? "TRENDING SERIES" : "TRENDING FILM", meta, clip(x.overview, 160), "https://image.tmdb.org/t/p/w1280" + x.backdrop_path);
            it.thumb = "https://image.tmdb.org/t/p/w780" + x.backdrop_path;
            it.tmdbId = x.id;
            done(it);
          });
        }, function (items) {
          items = items.filter(Boolean);
          if (!items.length) return;
          vm._trending = items;
          try { sdk.storage.set(TR_CACHE, JSON.stringify({ at: Date.now(), items: items })); } catch (_) {}
          vm._ctxKey = null;
          vm.updateContextRow(true);
        });
      });
    };

    // "My list": the Trakt watchlist, newest first, like a streaming service's list.
    c.methods.loadWatchlist = function () {
      var vm = this;
      if (!this.traktAccess || !this.traktClientId) return;
      if (this._wlAt && Date.now() - this._wlAt < 10 * 60 * 1000) return;
      this._wlAt = Date.now();
      httpJson("GET", "https://api.trakt.tv/sync/watchlist?sort_by=added&sort_how=desc&limit=30", {
        "Content-Type": "application/json", "trakt-api-version": "2",
        "trakt-api-key": this.traktClientId, "Authorization": "Bearer " + this.traktAccess
      }, null, function (code, list) {
        if (code !== 200 || !Array.isArray(list)) return;
        var items = list.map(function (w) {
          var isTv = w && w.type === "show", m = w && (isTv ? w.show : w.movie), ids = (m && m.ids) || {};
          if (!m || !/^tt\d+$/.test(ids.imdb || "")) return null;
          var it = mkRec(ids.imdb, isTv, m.title, "MY LIST", [m.year, isTv ? "Series" : "Film"].filter(Boolean).join("   ·   "), "", null);
          if (ids.tmdb) it.tmdbId = ids.tmdb;
          return it;
        }).filter(Boolean).slice(0, 20);
        if (items.length) vm.setRow("mylist", "My list", items);
      });
    };

    c.methods.loadRemoteQr = function () {
      var vm = this;
      httpJson("GET", "http://127.0.0.1:11471/api/remote-info?t=" + Date.now(), null, null, function (code, j) {
        vm.remoteQr = code === 200 && j && j.ok ? "http://127.0.0.1:11471/api/remote-qr.png?t=" + Date.now() : "";
      });
    };

    c.methods.addNuvioFavorite = function () {
      try {
        if (this.favorites === null || sdk.storage.get("owner.nuvioFav") === "1") return;
        var has = this.apps.some(function (a) { return a && String(a.appId) === "nuvio-tv"; });
        if (!has) return;
        if (this.favorites.indexOf("nuvio-tv") < 0) { this.favorites = this.favorites.concat(["nuvio-tv"]); this.save(); }
        sdk.storage.set("owner.nuvioFav", "1");
      } catch (_) {}
    };

    c.methods.fetchTraktPlayback = function (cb) {
      if (!this.traktAccess || !this.traktClientId) { cb([]); return; }
      httpJson("GET", "https://api.trakt.tv/sync/playback?limit=25", {
        "Content-Type": "application/json", "trakt-api-version": "2",
        "trakt-api-key": this.traktClientId, "Authorization": "Bearer " + this.traktAccess
      }, null, function (code, list) {
        if (code !== 200 || !Array.isArray(list)) { cb([]); return; }
        cb(list.map(function (p) {
          var isEp = p && p.type === "episode", m = p && (isEp ? p.show : p.movie), ids = (m && m.ids) || {};
          if (!/^tt\d+$/.test(ids.imdb || "")) return null;
          var pr = Math.max(0, Math.min(1, (Number(p.progress) || 0) / 100));
          if (pr < 0.01 || pr > 0.95) return null;
          var ep = p.episode || {};
          var meta = isEp ? ("Season " + ep.season + " · Episode " + ep.number + (ep.title ? " · " + ep.title : "")) : String(m.year || "");
          var it = mkRec(ids.imdb, isEp, m.title, "CONTINUE · TRAKT", meta, "", null);
          it.key = "cw:" + ids.imdb;
          it.source = "trakt";
          it.tmdbId = ids.tmdb || null;
          it.progress = pr;
          it.remainingLine = Math.round(pr * 100) + "% watched";
          if (isEp) { it._season = ep.season; it._episode = ep.number; it._stremioVideoId = ids.imdb + ":" + ep.season + ":" + ep.number; }
          it._mtime = Date.parse(p.paused_at) || 0;
          return it;
        }).filter(Boolean));
      });
    };

    c.methods.setRow = function (id, title, items) {
      this._rowData = this._rowData || {};
      this._rowData[id] = { title: title, items: (items || []).filter(Boolean) };
      this.rebuildRows();
    };

    c.methods.rebuildRows = function () {
      var vm = this, seen = {}, rows = [];
      var focusKey = this.zone === "watch" ? (this.watchRowList()[this.index] || {}).key : null;
      var heroKey = (this.watchItems[this.heroIndex] || {}).key;
      ["cw", "mylist", "mv_in", "mv_en", "tv_in", "tv_en", "picks"].forEach(function (id) {
        var r = vm._rowData && vm._rowData[id];
        if (!r) return;
        var items = r.items.filter(function (it) {
          var dk = it.imdbId || it.key;
          if (seen[dk]) return false;
          seen[dk] = true;
          return true;
        }).slice(0, 20);
        if (items.length) rows.push({ id: id, title: r.title, items: items });
      });
      this.rows = rows;
      this.watchItems = rows.reduce(function (a, r) { return a.concat(r.items); }, []);
      this.rowIdx = Math.max(0, Math.min(this.rowIdx || 0, rows.length - 1));
      if (focusKey) {
        var l = this.watchRowList();
        for (var i = 0; i < l.length; i++) if (l[i].key === focusKey) { this.index = i; break; }
        this.clamp();
      }
      var hi = 0;
      for (var j = 0; j < this.watchItems.length; j++) if (this.watchItems[j].key === heroKey) { hi = j; break; }
      if (this.watchItems.length) this.setHeroItem(hi);
      this.preloadWatchList(this.watchItems.slice(0, 4));
      rows.forEach(function (r) {
        r.items.slice(0, 8).forEach(function (it, k) { setTimeout(function () { vm.loadLogo(it); }, k * 90); });
      });
    };

    var NR_CACHE = "owner.newrel.v2", NR_TTL = 6 * 3600 * 1000;
    var NR_TITLES = { mv_in: "New Bollywood movies", mv_en: "New Hollywood movies", tv_in: "New Indian series", tv_en: "New Hollywood series" };
    var LANGS = { hi: "Hindi", ta: "Tamil", te: "Telugu", ml: "Malayalam", kn: "Kannada", bn: "Bengali", mr: "Marathi", pa: "Punjabi", gu: "Gujarati", en: "English", ko: "Korean", ja: "Japanese", es: "Spanish", fr: "French" };

    c.methods.loadNewReleases = function (force) {
      var vm = this, key = (root.OwnerVeilConfig || {}).tmdbKey || "", cache = null;
      if (!key) return;
      try { cache = sdk.storage.get(NR_CACHE); if (typeof cache === "string") cache = JSON.parse(cache); } catch (_) { cache = null; }
      if (cache && cache.rows && !this._nrPainted) {
        this._nrPainted = true;
        for (var rid in NR_TITLES) this.setRow(rid, NR_TITLES[rid], cache.rows[rid] || []);
      }
      if (!force && cache && Date.now() - (cache.at || 0) < NR_TTL) return;
      if (this._nrLoading) return;
      this._nrLoading = true;
      var T = "https://api.themoviedb.org/3/", q = "api_key=" + encodeURIComponent(key) + "&language=en-US&include_adult=false&page=1";
      var now = Date.now();
      function day(n) { return new Date(now - n * 864e5).toISOString().slice(0, 10); }
      var lists = [
        ["movie", true, T + "discover/movie?" + q + "&with_origin_country=IN&sort_by=popularity.desc&primary_release_date.gte=" + day(150) + "&primary_release_date.lte=" + day(10) + "&vote_count.gte=3"],
        ["movie", false, T + "discover/movie?" + q + "&with_original_language=en&sort_by=popularity.desc&with_release_type=4%7C5&release_date.gte=" + day(90) + "&release_date.lte=" + day(0) + "&vote_count.gte=40"],
        ["tv", true, T + "discover/tv?" + q + "&with_origin_country=IN&sort_by=popularity.desc&first_air_date.gte=" + day(180) + "&first_air_date.lte=" + day(0)],
        ["tv", false, T + "discover/tv?" + q + "&with_original_language=en&sort_by=popularity.desc&first_air_date.gte=" + day(120) + "&first_air_date.lte=" + day(0) + "&vote_count.gte=30"]
      ];
      eachAsync(lists, function (spec, done) {
        httpJson("GET", spec[2], null, null, function (code, j) {
          var res = (code === 200 && j && j.results || []).filter(function (x) { return x && x.backdrop_path; }).slice(0, 14);
          eachAsync(res, function (x, d2) {
            httpJson("GET", T + spec[0] + "/" + x.id + "/external_ids?api_key=" + encodeURIComponent(key), null, null, function (c3, e) {
              if (c3 !== 200 || !e || !/^tt\d+$/.test(e.imdb_id || "")) { d2(null); return; }
              var isTv = spec[0] === "tv";
              var year = String(x.release_date || x.first_air_date || "").slice(0, 4);
              var lang = LANGS[x.original_language] || String(x.original_language || "").toUpperCase();
              var meta = [year, lang, x.vote_average ? "★ " + Number(x.vote_average).toFixed(1) : "", isTv ? "Series" : "Film"].filter(Boolean).join("   ·   ");
              var it = mkRec(e.imdb_id, isTv, x.title || x.name, spec[1] ? (isTv ? "NEW SERIES · INDIA" : "NEW FILM · INDIA") : (isTv ? "NEW SERIES" : "NEW FILM"),
                meta, clip(x.overview, 160), "https://image.tmdb.org/t/p/w1280" + x.backdrop_path);
              it.thumb = "https://image.tmdb.org/t/p/w780" + x.backdrop_path;
              it.tmdbId = x.id;
              d2(it);
            });
          }, function (items) { done(items.filter(Boolean)); });
        });
      }, function (out) {
        vm._nrLoading = false;
        var rows = { mv_in: out[0] || [], mv_en: out[1] || [], tv_in: out[2] || [], tv_en: out[3] || [] };
        if (!rows.mv_in.length && !rows.mv_en.length && !rows.tv_in.length && !rows.tv_en.length) return;
        try { sdk.storage.set(NR_CACHE, JSON.stringify({ at: Date.now(), rows: rows })); } catch (_) {}
        for (var rid in NR_TITLES) vm.setRow(rid, NR_TITLES[rid], rows[rid]);
      });
    };

    // ---- Recommendations -------------------------------------------------
    // Key-free base: Cinemeta popular catalogs + Metahub artwork. IMDb ids open
    // straight into Stremio's detail page. With a TMDB key, "Because you watched"
    // picks are built from your most recent Stremio history and shown first.
    var META_IMG = "https://images.metahub.space/";
    var CINEMETA = "https://v3-cinemeta.strem.io/catalog/";
    var REC_CACHE = "owner.recs.v1", REC_TTL = 3 * 3600 * 1000;

    function clip(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }

    function mkRec(id, isTv, title, eyebrow, meta, desc, backdrop) {
      return {
        key: "rec:" + id, kind: "media", source: "stremio", eyebrow: eyebrow,
        mediaType: isTv ? "tv" : "movie", imdbId: id, title: title || "Untitled",
        sub: meta, meta: meta, heroLine: desc || "",
        progress: 0, minutesLeft: 0, remainingLine: "",
        backdrop: backdrop || (META_IMG + "background/large/" + id + "/img"),
        thumb: META_IMG + "background/medium/" + id + "/img",
        logo: META_IMG + "logo/medium/" + id + "/img",
        _stremioId: id, _stremioType: isTv ? "series" : "movie"
      };
    }

    function recFromCinemeta(m, type) {
      var id = m && (m.imdb_id || m.id);
      if (!id || !/^tt\d+$/.test(id)) return null;
      var isTv = type === "series";
      var year = String(m.releaseInfo || m.year || "").slice(0, 4);
      var genres = (m.genres || m.genre || []).slice(0, 2).join(" · ");
      var meta = [year, genres, m.imdbRating ? "IMDb " + m.imdbRating : "", isTv ? "Series" : "Film"]
        .filter(Boolean).join("   ·   ");
      return mkRec(id, isTv, m.name, isTv ? "POPULAR SERIES" : "POPULAR FILM", meta, clip(m.description, 160));
    }

    // Small parallel helper: run fn(item, done) for each item, then cb(results).
    function eachAsync(list, fn, cb) {
      var left = list.length, out = new Array(list.length);
      if (!left) { cb(out); return; }
      list.forEach(function (it, i) {
        var called = false;
        fn(it, function (res) {
          if (called) return; called = true;
          out[i] = res;
          if (--left === 0) cb(out);
        });
      });
    }

    c.methods.loadLogo = function (item) {
      if (!item || !item.logo || this.heroLogos[item.key] || typeof root.Image !== "function") return;
      var vm = this, img = new root.Image();
      img.onload = function () {
        if (!img.naturalWidth || img.naturalWidth < 40) return;
        if (typeof vm.$set === "function") vm.$set(vm.heroLogos, item.key, item.logo);
        else vm.heroLogos[item.key] = item.logo;
      };
      img.src = item.logo;
    };

    c.methods.applyRecommendations = function (items) {
      if (!items || !items.length) return false;
      this._recs = items.slice(0, 20);
      var personal = items.filter(function (it) { return /^BECAUSE/.test(it.eyebrow || ""); });
      if (personal.length) this.setRow("picks", "Top picks for you", personal);
      if (!this._ctxKey) this.updateContextRow(true);
      return true;
    };

    c.methods.fetchCinemetaRecs = function (cb) {
      eachAsync(["movie", "series"], function (type, done) {
        httpJson("GET", CINEMETA + type + "/top.json", null, null, function (code, j) {
          done(code === 200 && j && Array.isArray(j.metas) ? j.metas.slice(0, 14).map(function (m) { return recFromCinemeta(m, type); }) : []);
        });
      }, function (lists) {
        var a = lists[0] || [], b = lists[1] || [], out = [];
        for (var i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); }
        cb(out.filter(Boolean));
      });
    };

    c.methods.fetchPersonalRecs = function (seeds, cb) {
      var key = (root.OwnerVeilConfig || {}).tmdbKey || "";
      if (!key || !seeds.length) { cb([]); return; }
      var q = "api_key=" + encodeURIComponent(key);
      var TMDB = "https://api.themoviedb.org/3/";
      eachAsync(seeds, function (seed, done) {
        httpJson("GET", TMDB + "find/" + seed.imdbId + "?" + q + "&external_source=imdb_id", null, null, function (code, f) {
          var hit = f && ((f.movie_results && f.movie_results[0]) || (f.tv_results && f.tv_results[0]));
          if (code !== 200 || !hit) { done([]); return; }
          var t = f.tv_results && f.tv_results[0] ? "tv" : "movie";
          httpJson("GET", TMDB + t + "/" + hit.id + "/recommendations?" + q, null, null, function (c2, r) {
            var res = (c2 === 200 && r && r.results || []).filter(function (x) { return x && x.backdrop_path; }).slice(0, 5);
            eachAsync(res, function (x, d2) {
              httpJson("GET", TMDB + t + "/" + x.id + "/external_ids?" + q, null, null, function (c3, e) {
                if (c3 !== 200 || !e || !/^tt\d+$/.test(e.imdb_id || "")) { d2(null); return; }
                var year = String(x.release_date || x.first_air_date || "").slice(0, 4);
                var rating = x.vote_average ? "★ " + Number(x.vote_average).toFixed(1) : "";
                var meta = [year, rating, t === "tv" ? "Series" : "Film"].filter(Boolean).join("   ·   ");
                d2(mkRec(e.imdb_id, t === "tv", x.title || x.name, "BECAUSE YOU WATCHED " + String(seed.title || "").toUpperCase(),
                  meta, clip(x.overview, 160), "https://image.tmdb.org/t/p/w1280" + x.backdrop_path));
              });
            }, function (recs) { done(recs.filter(Boolean)); });
          });
        });
      }, function (lists) {
        var out = [];
        for (var i = 0; i < 5; i++) lists.forEach(function (l) { if (l[i]) out.push(l[i]); });
        cb(out);
      });
    };

    c.methods.loadRecommendations = function (force) {
      var vm = this, cache = null;
      try { cache = sdk.storage.get(REC_CACHE); if (typeof cache === "string") cache = JSON.parse(cache); } catch (_) { cache = null; }
      var history = (this._stremioWatchItems || []).filter(function (it) { return it && /^tt\d+$/.test(it.imdbId || ""); });
      var seedKey = history.slice(0, 2).map(function (it) { return it.imdbId; }).join(",");
      // Instant first paint from cache, then refresh in the background when stale.
      if (cache && Array.isArray(cache.items) && !this._hasCw) this.applyRecommendations(cache.items);
      if (!force && cache && cache.seeds === seedKey && Date.now() - (cache.at || 0) < REC_TTL) return;
      if (this._recLoading) return;
      this._recLoading = true;
      var watched = {};
      history.forEach(function (it) { watched[it.imdbId] = true; });
      eachAsync([0, 1], function (which, done) {
        if (which === 0) vm.fetchPersonalRecs(history.slice(0, 2), done);
        else vm.fetchCinemetaRecs(done);
      }, function (lists) {
        vm._recLoading = false;
        var seen = {}, merged = [];
        (lists[0] || []).concat(lists[1] || []).forEach(function (it) {
          if (!it || seen[it.imdbId] || watched[it.imdbId]) return;
          seen[it.imdbId] = true; merged.push(it);
        });
        if (!merged.length) return;
        try { sdk.storage.set(REC_CACHE, JSON.stringify({ at: Date.now(), seeds: seedKey, items: merged.slice(0, 20) })); } catch (_) {}
        vm.applyRecommendations(merged);
      });
    };

    c.methods.fetchTrendingFallback = function () {
      var vm = this, cfg = root.OwnerVeilConfig || {}, tmdbKey = cfg.tmdbKey || "";
      if (!tmdbKey) return;
      httpJson("GET", "https://api.themoviedb.org/3/trending/all/day?api_key=" + encodeURIComponent(tmdbKey), null, null, function (code, data) {
        if (code !== 200 || !data || !Array.isArray(data.results)) return;
        var items = [];
        data.results.slice(0, 10).forEach(function (r) {
          if (!r || !r.backdrop_path) return;
          var title = r.title || r.name || "Untitled";
          var isTv = r.media_type === "tv";
          var year = String(r.release_date || r.first_air_date || "").slice(0, 4);
          var ov = String(r.overview || "");
          if (ov.length > 92) ov = ov.slice(0, 91) + "…";
          items.push({
            key: (isTv ? "tv:" : "mv:") + r.id,
            kind: "media",
            eyebrow: isTv ? "TRENDING SERIES" : "TRENDING FILM",
            mediaType: isTv ? "tv" : "movie",
            tmdbId: r.id,
            title: title,
            sub: (year ? year + " · " : "") + (isTv ? "Series" : "Movie"),
            heroLine: (year ? year + " · " : "") + ov,
            progress: 0,
            minutesLeft: isTv ? 45 : 115,
            remainingLine: "",
            backdrop: "https://image.tmdb.org/t/p/original" + r.backdrop_path,
            thumb: "https://image.tmdb.org/t/p/w500" + r.backdrop_path
          });
        });
        if (items.length) {
          vm.watchItems = items;
          vm.preloadWatchList(items);
          vm.setHeroItem(0);
          items.slice(0, 6).forEach(function (it) { vm.enrichTmdb(it); });
        }
      });
    };

    c.methods.openTraktConnect = function () {
      var vm = this;
      if (!this.traktClientId) {
        this.status = "Trakt Client ID not configured";
        return;
      }
      this.traktModal = {
        userCode: "……",
        verificationUrl: "https://trakt.tv/activate",
        qrUrl: "https://trakt.tv/activate",
        qrMatrix: QR.encode("https://trakt.tv/activate"),
        status: "Requesting pairing code from Trakt…"
      };
      httpJson("POST", "https://api.trakt.tv/oauth/device/code",
        { "Content-Type": "application/json" },
        JSON.stringify({ client_id: this.traktClientId }),
        function (code, j) {
          if (!vm.traktModal) return;
          if (code !== 200 || !j || !j.user_code) {
            vm.traktModal.status = "Trakt request failed (HTTP " + code + ")";
            return;
          }
          var baseUrl = String(j.verification_url || "https://trakt.tv/activate").replace(/\/+$/, "");
          var qrUrl = baseUrl + "/" + j.user_code;
          vm.traktModal = {
            userCode: j.user_code,
            verificationUrl: baseUrl,
            qrUrl: qrUrl,
            qrMatrix: QR.encode(qrUrl),
            deviceCode: j.device_code,
            interval: Math.max(5, Number(j.interval) || 5),
            status: "Scan QR or visit " + baseUrl + " and enter the code"
          };
          vm.pollTraktDevice();
        });
    };

    c.methods.pollTraktDevice = function () {
      var vm = this;
      clearTimeout(this._traktPoll);
      if (!this.traktModal || !this.traktModal.deviceCode) return;
      var modal = this.traktModal;
      this._traktPoll = setTimeout(function () {
        if (!vm.traktModal || vm.traktModal.deviceCode !== modal.deviceCode) return;
        httpJson("POST", "https://api.trakt.tv/oauth/device/token",
          { "Content-Type": "application/json" },
          JSON.stringify({ code: modal.deviceCode, client_id: vm.traktClientId }),
          function (code, j) {
            if (!vm.traktModal) return;
            if (code === 200 && j && j.access_token) {
              vm.traktAccess = j.access_token;
              vm.traktRefresh = j.refresh_token || "";
              vm.traktExpires = Date.now() + (Number(j.expires_in) || 86400) * 1000;
              vm.traktModal = null;
              vm.save();
              vm.fetchWatchData();
              return;
            }
            if (code === 400 || code === 429) {
              if (code === 429) modal.interval = Math.min(15, modal.interval + 2);
              vm.pollTraktDevice();
            } else {
              vm.traktModal.status = "Pairing expired or denied (HTTP " + code + "). Press Back.";
            }
          });
      }, (modal.interval || 5) * 1000);
    };

    c.methods.stremioServerCtrl = function (action) {
      httpJson("GET", "http://127.0.0.1:11471/" + action, null, null, function () {});
    };

    c.methods.launchStremio = function (targetRoute) {
      var vm = this;
      var stremio = this.apps.filter(function (a) { return /stremio/i.test(a.appName || ""); })[0];
      if (stremio) {
        if (this._video) this._video.stop();
        this.stremioServerCtrl("start");
        var cleanTarget = targetRoute ? String(targetRoute).replace(/^#?\/?/, "") : "";
        var proxyUrl = "http://127.0.0.1:11472/?server=" + encodeURIComponent("http://127.0.0.1:11470") +
          (cleanTarget ? "&target=" + encodeURIComponent(cleanTarget) + "#/" + cleanTarget : "");
        this.run(function () { return vm._platform.launchApp(stremio.appId, proxyUrl); });
      } else {
        this.status = "Stremio app not found in native inventory";
      }
    };

    c.methods.launchJellyfin = function (itemId, itemType) {
      var vm = this;
      var jf = this.apps.filter(function (a) {
        return String(a.appId) === "jellyfin-moonfin" || /jellyfin|moonfin/i.test(a.appName || "");
      })[0];
      if (!jf) { this.status = "Jellyfin (Moonfin) not found in native inventory"; return; }
      if (this._video) this._video.stop();
      var url = "http://127.0.0.1:8099/" + (itemId ? "?itemId=" + encodeURIComponent(itemId) + "&itemType=" + encodeURIComponent(itemType || "movie") : "");
      this.run(function () { return vm._platform.launchApp(jf.appId, url); });
    };

    c.methods.appByName = function (re) {
      return this.apps.filter(function (a) { return re.test(String(a.appName || "") + " " + String(a.appId || "")); })[0] || null;
    };
    c.methods.openInApp = function (which, wItem) {
      var vm = this, app, url, type = (wItem.mediaType === "tv" || wItem._stremioType === "series") ? "series" : "movie";
      if (which === "nuvio") {
        app = this.appByName(/nuvio/i);
        url = "http://127.0.0.1:8098/" + (wItem.imdbId ? "?contentTarget=" + encodeURIComponent("nuvio://imdb/" + type + "/" + wItem.imdbId) : "");
      } else {
        app = this.appByName(/aiostreams/i);
        url = "http://127.0.0.1:8097/" + (wItem._aioId ? "#/item/" + encodeURIComponent(wItem._aioId)
          : "?veilOpen=" + encodeURIComponent((wItem.imdbId || "") + "|" + type + "|" + (wItem.title || "")));
      }
      if (!app) { this.status = which + " is not installed"; return; }
      if (this._video) this._video.stop();
      this.run(function () { return vm._platform.launchApp(app.appId, url); });
    };
    c.methods.openContinueItem = function (wItem) {
      if (!wItem) return;
      if (wItem.source === "nuvio" || wItem.source === "aiostreams") { this.openInApp(wItem.source, wItem); return; }
      var itemId = wItem._stremioId || wItem.imdbId || (wItem.tmdbId ? "tmdb:" + wItem.tmdbId : "");
      if (wItem.source === "jellyfin" || wItem.launchAppId === "jellyfin-moonfin") {
        this.launchJellyfin(itemId, wItem.mediaType === "tv" ? "episode" : "movie");
        return;
      }
      if (wItem.launchAppId && String(wItem.launchAppId) !== "2568") {
        var vm = this;
        var stremioApp = this.apps.filter(function (a) { return /stremio/i.test(a.appName || ""); })[0];
        if (!stremioApp || String(wItem.launchAppId) !== String(stremioApp.appId)) {
          if (this._video) this._video.stop();
          this.run(function () { return vm._platform.launchApp(wItem.launchAppId); });
          return;
        }
      }
      var metaType = (wItem.mediaType === "tv" || wItem._stremioType === "series") ? "series" : "movie";
      var videoId = wItem._stremioVideoId ||
        (metaType === "series" && itemId && wItem._season && wItem._episode ? (itemId + ":" + wItem._season + ":" + wItem._episode) : itemId);
      var target = itemId
        ? ("detail/" + metaType + "/" + itemId + (videoId && videoId !== itemId ? "/" + videoId : ""))
        : "board";
      this.launchStremio(target);
    };

    c.methods.handleTextInput = function (text, submit) {
      if (typeof text !== "string" || !text.trim()) return;
      var q = text.trim(), doc = root.document;
      if (doc && typeof doc.querySelector === "function") {
        var el = doc.activeElement && /^(INPUT|TEXTAREA)$/i.test(doc.activeElement.tagName || "")
          ? doc.activeElement
          : doc.querySelector("input,textarea");
        if (el) {
          el.value = q;
          try { el.dispatchEvent(new root.Event("input", { bubbles: true })); } catch (_) {}
          try { el.dispatchEvent(new root.Event("change", { bubbles: true })); } catch (_) {}
          if (submit && el.form && typeof el.form.submit === "function") el.form.submit();
          return;
        }
      }
      this.status = "Voice: " + q;
      if (submit) this.launchStremio("#/search?search=" + encodeURIComponent(q));
    };

    c.methods._connectInputWs = function () {
      if (typeof root.WebSocket !== "function" || !this._running) return;
      var vm = this;
      try {
        var ws = new root.WebSocket("ws://127.0.0.1:11471/ws/input");
        this._inputWs = ws;
        ws.onmessage = function (ev) {
          try {
            var msg = JSON.parse(ev.data || "{}");
            if (msg && msg.type === "text" && msg.text) vm.handleTextInput(msg.text, !!msg.submit);
          } catch (_) {}
        };
        ws.onclose = function () {
          if (vm._inputWs === ws) vm._inputWs = null;
          if (vm._running) vm._wsTimer = setTimeout(function () { vm._connectInputWs(); }, 5000);
        };
        ws.onerror = function () { try { ws.close(); } catch (_) {} };
      } catch (_) {}
    };

    c.methods.start = function () {
      if (this._running) return;
      originalStart.call(this);
      injectStyles();
      var vm = this;
      this.stremioServerCtrl("stop");
      clearInterval(this._clock);
      this._clock = setInterval(function () { vm.now = new Date(); }, 15000);
      this._onReturn = function () {
        if (root.document && root.document.hidden) return;
        vm.startVideo();
        vm.fetchWatchData();
        clearTimeout(vm._retFetchTimer);
        vm._retFetchTimer = setTimeout(function () { vm.fetchWatchData(); }, 1200);
        vm.stremioServerCtrl("stop");
      };
      this._videoVisibility = function () {
        if (root.document && root.document.hidden) {
          if (vm._video) vm._video.stop();
        } else {
          vm._onReturn();
        }
      };
      if (root.document && root.document.addEventListener) {
        root.document.addEventListener("visibilitychange", this._videoVisibility);
      }
      if (root.addEventListener) {
        root.addEventListener("focus", this._onReturn);
      }
      this._connectInputWs();
      this.$nextTick(function () {
        vm.startVideo();
        vm.armSaver();
        vm.fetchWeather();
        vm.fetchWatchData();
      });
      this._weatherTimer = setInterval(function () { vm.fetchWeather(); }, 900000);
      this._heroCycle = setInterval(function () {
        if (vm.view === "home" && vm.zone !== "watch" && !vm.traktModal && vm.watchItems.length > 1) {
          vm.setHeroItem((vm.heroIndex + 1) % vm.watchItems.length);
        }
      }, 12000);
      // JS-driven smooth Ken Burns drift on shared backdrop stage (pauses briefly while scrolling tiles)
      this._driftT = 0;
      clearInterval(this._driftTimer);
      this._driftTimer = setInterval(function () {
        if (!vm.motion || vm.traktModal || vm.view !== "home" || vm.picker) return;
        if (root.document && root.document.hidden) return;
        if (Date.now() < (vm._navPauseUntil || 0) + 4000) return;
        if (!root.document || !root.document.getElementById) return;
        vm._driftT += 0.018;
        var ease = 0.5 - 0.5 * Math.cos(vm._driftT);
        var sc = (1 + 0.08 * ease).toFixed(4);
        var tx = (-1.6 * ease).toFixed(3);
        var ty = (-1.0 * ease).toFixed(3);
        var tf = "scale(" + sc + ") translate(" + tx + "%," + ty + "%)";
        var el = root.document.getElementById("veil-bd-stage");
        if (el && el.style) el.style.transform = tf;
      }, 80);
      this._imageCache = this._imageCache || [];
      if (!this._imageCache.length && typeof root.Image === "function") {
        Object.keys((root.CleanHomeConfig || {}).icons || {}).map(function (key) {
          return root.CleanHomeConfig.icons[key];
        }).concat(["metal-icon-atlas.png", "metal-tab-atlas.png"]).forEach(function (path) {
          var image = new root.Image();
          image.src = asset + path;
          vm._imageCache.push(image);
        });
      }
    };

    c.methods.stop = function () {
      if (this._video) this._video.stop();
      clearInterval(this._weatherTimer);
      clearInterval(this._heroCycle);
      clearInterval(this._driftTimer);
      clearTimeout(this._traktPoll);
      clearTimeout(this._wsTimer);
      clearTimeout(this._retFetchTimer);
      if (this._inputWs) { try { this._inputWs.close(); } catch (_) {} this._inputWs = null; }
      if (root.document && root.document.removeEventListener) {
        root.document.removeEventListener("visibilitychange", this._videoVisibility);
      }
      if (root.removeEventListener && this._onReturn) {
        root.removeEventListener("focus", this._onReturn);
      }
      originalStop.call(this);
    };

    c.methods.shine = function () {};

    c.methods.select = function () {
      var vm = this;
      if (this.traktModal) {
        clearTimeout(this._traktPoll);
        this.traktModal = null;
        return;
      }
      if (this.zone === "top") {
        if (this.index === 3) { this.show("prefs"); return; }
        this.show(["home", "inputs", "tv"][this.index]);
        return;
      }
      if (this.view === "home" && this.zone === "watch") {
        var wItem = this.watchRowList()[this.index];
        if (!wItem) return;
        if (wItem.kind === "connect") { this.openTraktConnect(); return; }
        if (wItem.progress > 0 || /CONTINUE/.test(wItem.eyebrow || "")) { this.openContinueItem(wItem); return; }
        this.openPicker(wItem);
        return;
      }
      var item = this.list()[this.index];
      if (item == null) return;
      if (this.view === "tv") {
        if (this.index === 0) { if (this._video) this._video.stop(); this.run(function () { return vm._platform.openSettings(); }); }
        else if (this.index === 1) this.show("apps");
        else if (this.index === 2) this.show("prefs");
        else if (this.index === 3) { this.fetchWatchData(); this.status = "Refreshing Continue Watching…"; this.show("home"); }
        else this.show(this.index === 4 ? "savers" : "backgrounds");
      } else if (this.view === "backgrounds" || this.view === "savers") {
        if (this.view === "savers" && this.index === 0) {
          if (!root.OwnerMedia.selected("saver").video) { this.status = "Add a Video First"; return; }
          this.run(function () {
            if (vm._video) vm._video.stop();
            return sdk.me.req("screen-saver").open("screenMode", { from: "launcher" });
          });
          return;
        }
        var kind = this.view === "savers" ? "saver" : "home";
        var media = root.OwnerMedia.list()[this.index - (kind === "saver" ? 1 : 0)];
        this.run(function () {
          root.OwnerMedia.select(kind, media.id);
          vm.mediaRevision++;
          if (kind === "home") { if (vm._video) vm._video.stop(); vm._video = null; vm.startVideo(); }
        });
      } else if (this.view === "prefs") {
        if (this.index === 0) {
          var tIdx = 0;
          for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === this.themeId) { tIdx = i; break; }
          this.themeId = THEMES[(tIdx + 1) % THEMES.length].id;
          this.save();
        } else if (this.index === 1) {
          this.artColors = !this.artColors;
          this.save();
          if (this.watchItems[this.heroIndex]) this.updateHeroAccent(this.watchItems[this.heroIndex]);
        } else if (this.index === 2) {
          this.motion = !this.motion;
          this.save();
        } else if (this.index === 3) this.show("edit");
        else if (this.index === 4) this.show("reorder");
        else if (this.index === 5) {
          this.videoEnabled = !this.videoEnabled;
          this.save();
          if (this.videoEnabled) this.startVideo(); else if (this._video) this._video.stop();
        } else this.show("tv");
      } else if (this.view === "inputs") {
        if (this._video) this._video.stop();
        this.run(function () { return vm._platform.changeSource(item.sourceId); });
      } else if (this.view === "edit") {
        var ids = this.shelf().map(function (a) { return String(a.appId); });
        var at = ids.indexOf(String(item.appId));
        if (at < 0) ids.push(String(item.appId)); else ids.splice(at, 1);
        this.favorites = ids;
        this.save();
      } else if (this.view === "reorder") {
        this.moving = !this.moving;
      } else if (this.view === "about") {
        this.show("tv");
      } else {
        this.appIndex = this.index;
        if (/stremio/i.test(item.appName || "")) { this.launchStremio(); return; }
        if (String(item.appId) === "jellyfin-moonfin" || /jellyfin|moonfin/i.test(item.appName || "")) { this.launchJellyfin(); return; }
        if (this._video) this._video.stop();
        this.run(function () { return vm._platform.launchApp(item.appId); });
      }
    };

    var PROVIDER_APPS = [
      [/netflix/i, /netflix/i], [/prime|amazon/i, /prime|amazon/i], [/hotstar|jio/i, /hotstar|jio ?cinema/i],
      [/zee ?5/i, /zee ?5/i], [/sony ?liv/i, /sony ?liv/i], [/apple tv/i, /apple ?tv/i], [/youtube/i, /youtube/i],
      [/mx ?player/i, /mx ?player/i], [/sun ?nxt/i, /sun ?nxt/i], [/aha/i, /^aha/i], [/eros/i, /eros/i], [/hoichoi/i, /hoichoi/i]
    ];
    c.methods.openPicker = function (item) {
      var vm = this, key = (root.OwnerVeilConfig || {}).tmdbKey || "";
      var base = [{ label: "Stremio", note: "Opens this title", kind: "stremio" }];
      if (this.appByName(/nuvio/i)) base.push({ label: "Nuvio", note: "Opens this title", kind: "nuvio" });
      if (this.appByName(/aiostreams/i)) base.push({ label: "AIOStreams", note: "Opens this title", kind: "aiostreams" });
      var yt = this.apps.filter(function (a) { return /^youtube$/i.test(String(a.appName || "").trim()); })[0];
      if (yt) base.push({ label: "YouTube", note: "Trailer and clips", kind: "youtube", appId: yt.appId });
      this.picker = { item: item, index: 0, options: base, status: "Checking where it streams…" };
      if (item.imdbId && this.appByName(/jellyfin|moonfin/i)) {
        httpJson("GET", "http://127.0.0.1:11471/api/jf-find?imdb=" + encodeURIComponent(item.imdbId), null, null, function (code, j) {
          if (!vm.picker || vm.picker.item !== item || !j || !j.ok) return;
          var opts = vm.picker.options.slice();
          opts.splice(1, 0, { label: "Jellyfin", note: "In your library", kind: "jellyfin", jfId: j.id, jfType: j.type });
          vm.picker = Object.assign({}, vm.picker, { options: opts });
        });
      }
      if (!key) { this.picker.status = ""; return; }
      var T = "https://api.themoviedb.org/3/", q = "api_key=" + encodeURIComponent(key);
      var type = item.mediaType === "tv" ? "tv" : "movie";
      function withId(cb) {
        if (item.tmdbId) { cb(item.tmdbId, type); return; }
        httpJson("GET", T + "find/" + item.imdbId + "?" + q + "&external_source=imdb_id", null, null, function (code, f) {
          var hit = f && ((f.movie_results && f.movie_results[0]) || (f.tv_results && f.tv_results[0]));
          if (!hit) { cb(null); return; }
          cb(hit.id, f.tv_results && f.tv_results[0] ? "tv" : "movie");
        });
      }
      withId(function (id, t) {
        if (!vm.picker || vm.picker.item !== item) return;
        if (!id) { vm.picker.status = ""; return; }
        httpJson("GET", T + t + "/" + id + "/watch/providers?" + q, null, null, function (code, j) {
          if (!vm.picker || vm.picker.item !== item) return;
          var r = j && j.results && (j.results.IN || j.results.US) || {};
          var names = [], seen = {};
          (r.flatrate || []).concat(r.free || [], r.ads || []).forEach(function (p) {
            if (p && p.provider_name && !seen[p.provider_name]) { seen[p.provider_name] = 1; names.push(p.provider_name); }
          });
          var found = [];
          if (names.some(function (n) { return /youtube/i.test(n); })) {
            vm.picker.options.forEach(function (o) { if (o.kind === "youtube") { o.label = "YouTube"; o.note = "Watch on YouTube"; } });
          }
          names.forEach(function (n) {
            for (var i = 0; i < PROVIDER_APPS.length; i++) {
              if (!PROVIDER_APPS[i][0].test(n)) continue;
              var app = vm.apps.filter(function (a) { return PROVIDER_APPS[i][1].test(String(a.appName || "")); })[0];
              if (app && !found.some(function (f) { return f.appId === app.appId; })) found.push({ label: app.appName, note: "Opens " + app.appName + " · search for the title there", kind: "app", appId: app.appId });
              return;
            }
          });
          var others = names.filter(function (n) { return !PROVIDER_APPS.some(function (p) { return p[0].test(n); }); });
          vm.picker = Object.assign({}, vm.picker, {
            options: vm.picker.options.concat(found),
            status: names.length ? ("Available on " + names.slice(0, 5).join(", ") + (others.length && !found.length ? " (app not installed)" : "")) : "Not on a streaming service in India"
          });
        });
      });
    };
    c.methods.pickerChoose = function () {
      var p = this.picker; if (!p) return;
      var opt = p.options[p.index]; if (!opt) return;
      var vm = this, item = p.item;
      this.picker = null;
      if (opt.kind === "stremio") { this.openContinueItem(item); return; }
      if (opt.kind === "nuvio" || opt.kind === "aiostreams") { this.openInApp(opt.kind, item); return; }
      if (opt.kind === "jellyfin") { this.launchJellyfin(opt.jfId, opt.jfType === "Series" ? "series" : "movie"); return; }
      if (opt.kind === "youtube") {
        // The TV's own voice search opens YouTube on a query the same way.
        var q = (item.title || "") + (/YouTube/.test(opt.note || "") && !/Trailer/.test(opt.note) ? "" : " trailer");
        if (this._video) this._video.stop();
        this.run(function () { return vm._platform.launchApp(opt.appId, "?launch=voice&vq=" + encodeURIComponent(q.trim())); });
        return;
      }
      if (this._video) this._video.stop();
      this.run(function () { return vm._platform.launchApp(opt.appId); });
    };

    c.methods.handleKey = function (code) {
      this.armSaver();
      if (this.picker) {
        if (code === k.BACK || code === k.RETURN) { this.picker = null; return true; }
        if (code === k.UP) this.picker.index = Math.max(0, this.picker.index - 1);
        else if (code === k.DOWN) this.picker.index = Math.min(this.picker.options.length - 1, this.picker.index + 1);
        else if (code === k.ENTER) this.pickerChoose();
        return true;
      }
      if (this.traktModal) {
        if (code === k.BACK || code === k.RETURN || code === k.ENTER) {
          clearTimeout(this._traktPoll);
          this.traktModal = null;
          return true;
        }
        return true;
      }
      var settingsKeys = [k.MENU, k.SETTINGS, k.SETTING].filter(function (value) { return value != null; });
      if (settingsKeys.indexOf(code) >= 0) {
        var vm = this;
        this.run(function () { return vm._platform.openSettings(); });
        return true;
      }
      if ([k.LEFT, k.RIGHT, k.UP, k.DOWN, k.ENTER, k.BACK, k.RETURN].indexOf(code) < 0) return false;
      this._navPauseUntil = Date.now() + 380;
      if (code === k.BACK || code === k.RETURN) {
        if (this.moving) { this.moving = false; return true; }
        if (this.view === "backgrounds" || this.view === "savers") {
          var menuIndex = this.view === "savers" ? 4 : 5;
          this.show("tv");
          this.index = menuIndex;
          return true;
        }
        if (this.view !== "home") { this.show("home"); return true; }
        if (this.zone === "watch") { this.zone = "shelf"; this.index = this.appIndex || 0; this.clamp(); return true; }
        this.zone = "top";
        this.index = 0;
        return true;
      }
      if (code === k.ENTER) { this.select(); return true; }
      if (this.moving) {
        var ids = this.shelf().map(function (a) { return String(a.appId); });
        var to = Math.max(0, Math.min(ids.length - 1, this.index + (code === k.LEFT ? -1 : code === k.RIGHT ? 1 : 0)));
        if (to !== this.index) {
          ids.splice(to, 0, ids.splice(this.index, 1)[0]);
          this.index = to;
          this.favorites = ids;
          this.save();
        }
        return true;
      }
      if (this.zone === "top") {
        if (code === k.DOWN) {
          if (this.view === "home") {
            this.zone = "shelf";
            this.index = this.appIndex || 0;
          } else {
            this.show(["home", "inputs", "tv", "prefs"][this.index] || "home");
          }
        } else if (code === k.LEFT) this.index--;
        else if (code === k.RIGHT) this.index++;
      } else if (this.view === "home" && this.zone === "watch") {
        this._rowPos = this._rowPos || {};
        if (code === k.UP || code === k.DOWN) {
          this._rowPos[this.rowIdx] = this.index;
          var nr = this.rowIdx + (code === k.UP ? -1 : 1);
          if (nr < 0) {
            this.zone = "shelf";
            this.index = this.appIndex || 0;
          } else if (nr < this.rows.length) {
            this.rowIdx = nr;
            this.index = this._rowPos[nr] || 0;
            this.clamp();
            this.syncHeroToWatch();
            return true;
          }
        } else if (code === k.LEFT) {
          this.index--;
          this.clamp();
          this.syncHeroToWatch();
          return true;
        } else if (code === k.RIGHT) {
          this.index++;
          this.clamp();
          this.syncHeroToWatch();
          return true;
        }
      } else if (this.view === "inputs") {
        var columns = 4, row = Math.floor(this.index / columns), count = this.list().length;
        if (code === k.UP) { if (row > 0) this.index -= columns; else { this.zone = "top"; this.index = this.tab(); } }
        else if (code === k.DOWN) { if ((row + 1) * columns < count) this.index = Math.min(count - 1, this.index + columns); }
        else if (code === k.LEFT) { if (this.index % columns > 0) this.index--; }
        else if (code === k.RIGHT) { if (this.index % columns < columns - 1 && this.index + 1 < count) this.index++; }
      } else if (code === k.UP) {
        if (["tv", "prefs", "backgrounds", "savers"].indexOf(this.view) >= 0 && this.index > 0) this.index--;
        else {
          this.appIndex = this.view === "home" ? this.index : this.appIndex;
          this.zone = "top";
          this.index = this.tab();
        }
      } else if (code === k.DOWN) {
        if (["tv", "prefs", "backgrounds", "savers"].indexOf(this.view) >= 0) this.index++;
        else if (this.view === "apps" || this.view === "edit") this.index += 5;
        else if (this.view === "home" && this.rows.length) {
          this.appIndex = this.index;
          this.zone = "watch";
          this.rowIdx = 0;
          this.index = ((this._rowPos || {})[0]) || 0;
          this.clamp();
          this.syncHeroToWatch();
          return true;
        }
      } else {
        this.index += code === k.LEFT ? -1 : 1;
      }
      this.clamp();
      return true;
    };

    c.methods.syncHeroToWatch = function () {
      var vm = this;
      clearTimeout(this._heroSyncTimer);
      this._heroSyncTimer = setTimeout(function () { vm._syncHeroNow(); }, 220);
    };
    c.methods._syncHeroNow = function () {
      var item = this.watchRowList()[this.index];
      if (!item || item.kind !== "media") return;
      for (var i = 0; i < this.watchItems.length; i++) {
        if (this.watchItems[i].key === item.key) { this.setHeroItem(i); break; }
      }
    };

    c.methods.announce = function () {
      if (!sdk.tts || !sdk.tts.isEnable()) return;
      var a = this.zone === "top"
        ? ["Home", "Inputs", "TV", "Preferences"][this.index]
        : this.list()[this.index];
      if (!a) return;
      var label = typeof a === "string" ? a : a.appId != null ? appDisplayName(a) : (a.title || this.sourceName(a));
      if (label) sdk.tts.speak(label);
    };

    c.render = function (h) {
      var vm = this, s = (root.innerWidth || 1920) / 1920;
      var theme = themeById(this.themeId);
      var accent = (this.artColors && this.heroAccent) ? this.heroAccent : theme.accent;
      var ink = "#F4F5F7", darkInk = "#111318", muted = "rgba(244,245,247,0.68)";
      var glass = "rgba(255,255,255,0.09)", line = "rgba(255,255,255,0.16)";
      var tab = this.tab();
      function px(n) { return Math.round(n * s) + "px"; }
      function box(x, y, w, ht, extra) {
        return Object.assign({ position: "absolute", left: px(x), top: px(y), width: px(w), height: px(ht), boxSizing: "border-box" }, extra || {});
      }
      function text(key, x, y, w, ht, size, value, extra) {
        return h("div", {
          key: key,
          style: box(x, y, w, ht, Object.assign({ fontSize: px(size), lineHeight: px(ht), color: ink, fontWeight: "400", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, extra || {}))
        }, [value]);
      }
      function button(key, label, x, y, w, ht, focused, action, children, extra) {
        return h("div", {
          key: key,
          attrs: { role: "button", "aria-label": label, tabindex: focused ? "0" : "-1" },
          style: box(x, y, w, ht, Object.assign({ color: ink, fontSize: px(28), outline: "none", cursor: "pointer" }, extra || {})),
          on: { click: action }
        }, children || [label]);
      }

      var nodes = [];
      var homeMedia = root.OwnerMedia ? root.OwnerMedia.selected("home") : null;
      var poster = homeMedia ? homeMedia.poster : null;
      var playingWallpaper = !!(homeMedia && homeMedia.video && this.videoPlaying);
      var hero = this.watchItems[this.heroIndex] || null;
      var driftClass = (this.motion && !this.traktModal) ? "veil-bd veil-bd-drift" : "veil-bd";

      // 1. Backdrop layer (TMDB/Trakt hero art or custom wallpaper or Veil dark gradient)
      nodes.push(h("div", {
        key: "bg-base",
        style: box(0, 0, 1920, 1080, {
          backgroundColor: theme.bg,
          backgroundImage: poster && !hero ? "url(\"" + asset + poster + "\")" :
            "radial-gradient(circle at 74% 26%, rgba(255,255,255,0.08) 0%, transparent 56%)",
          backgroundSize: "cover",
          backgroundPosition: "center center",
          opacity: playingWallpaper ? "0" : "1"
        })
      }));
      var stageChildren = [];
      if (!playingWallpaper) {
        stageChildren.push(h("div", {
          key: "bd-a",
          attrs: { id: "veil-bd-a", "class": "veil-bd" },
          style: box(0, 0, 1920, 1080, {
            backgroundImage: this.heroBdA ? "url(\"" + this.heroBdA + "\")" : "none",
            backgroundSize: "cover",
            backgroundPosition: "center center",
            opacity: (this.heroBdA && this.heroBdActive === "a") ? "1" : "0"
          })
        }));
        stageChildren.push(h("div", {
          key: "bd-b",
          attrs: { id: "veil-bd-b", "class": "veil-bd" },
          style: box(0, 0, 1920, 1080, {
            backgroundImage: this.heroBdB ? "url(\"" + this.heroBdB + "\")" : "none",
            backgroundSize: "cover",
            backgroundPosition: "center center",
            opacity: (this.heroBdB && this.heroBdActive === "b") ? "1" : "0"
          })
        }));
      }
      nodes.push(h("div", {
        key: "bd-stage",
        attrs: { id: "veil-bd-stage", "class": "veil-stage" },
        style: box(0, 0, 1920, 1080, { pointerEvents: "none" })
      }, stageChildren));

      // 2. Pre-baked dark vignette scrims (NO live blur!)
      var rgb = theme.bgRgb;
      nodes.push(h("div", {
        key: "scrim-bottom",
        style: box(0, 0, 1920, 1080, {
          pointerEvents: "none",
          backgroundImage: "linear-gradient(180deg, rgba(0,0,0,0.44) 0%, rgba(" + rgb + ",0.08) 26%, rgba(" + rgb + ",0.58) 60%, rgba(" + rgb + ",0.96) 88%, " + theme.bg + " 100%)"
        })
      }));
      nodes.push(h("div", {
        key: "scrim-left",
        style: box(0, 0, 1920, 1080, {
          pointerEvents: "none",
          backgroundImage: "linear-gradient(90deg, " + theme.bg + " 0%, rgba(" + rgb + ",0.78) 28%, rgba(" + rgb + ",0.22) 56%, transparent 82%)"
        })
      }));

      // 3. Top bar (Home / Inputs / TV pills + centered clock & weather + Settings gear)
      var topNav = [
        { label: "Home", glyph: "●", w: 152 },
        { label: "Inputs", w: 156 },
        { label: "TV", w: 118 }
      ];
      var navX = 64;
      topNav.forEach(function (it, i) {
        var focused = vm.zone === "top" && vm.index === i;
        var active = !focused && ((i === 0 && tab === 0) || (i === 1 && tab === 1) || (i === 2 && tab === 2));
        nodes.push(button("top-" + i, it.label, navX, 28, it.w, 58, focused, function () {
          vm.zone = "top"; vm.index = i; vm.select();
        }, [
          h("div", {
            attrs: { "class": "veil-pill" },
            style: {
              width: "100%", height: "100%", borderRadius: px(29),
              backgroundColor: focused ? ink : active ? "rgba(255,255,255,0.16)" : glass,
              border: px(1) + " solid " + (focused ? "transparent" : line),
              color: focused ? darkInk : ink,
              fontSize: px(26), fontWeight: focused || i === 0 ? "700" : "600",
              lineHeight: px(56), textAlign: "center"
            }
          }, [it.glyph ? h("span", { style: { color: focused ? darkInk : accent, marginRight: px(8) } }, [it.glyph]) : null, it.label])
        ]));
        navX += it.w + 14;
      });

      // Center: live clock + Open-Meteo weather (Delhi)
      var clockStr = pad2(this.now.getHours()) + ":" + pad2(this.now.getMinutes());
      var weatherStr = this.weather ? ("  " + weatherGlyph(this.weather) + " " + this.weather.tempC + "°C · " + this.weatherCity) : ("  " + this.weatherCity);
      nodes.push(text("clock-weather", 560, 28, 800, 58, 32, clockStr + weatherStr, {
        textAlign: "center", fontWeight: "600", letterSpacing: px(0.4), fontVariantNumeric: "tabular-nums"
      }));

      // Right: Settings gear pill
      var gearFocused = this.zone === "top" && this.index === 3;
      nodes.push(button("top-3", "Preferences", 1798, 28, 58, 58, gearFocused, function () {
        vm.zone = "top"; vm.index = 3; vm.select();
      }, [
        h("div", {
          attrs: { "class": "veil-pill" },
          style: {
            width: "100%", height: "100%", borderRadius: px(29),
            backgroundColor: gearFocused ? ink : glass,
            border: px(1) + " solid " + (gearFocused ? "transparent" : line),
            color: gearFocused ? darkInk : ink,
            fontSize: px(28), lineHeight: px(56), textAlign: "center"
          }
        }, ["⚙"])
      ]));

      // 4. Main Home View vs Utility Views
      var appView = ["home", "apps", "edit", "reorder"].indexOf(this.view) >= 0;
      // Home stack (apps, then card rows) slides up as focus moves down the rows.
      var ROW_TOP = 790, ROW_STEP = 300;
      var stackPos = this.view === "home" && this.zone === "watch" ? (this.rowIdx || 0) + 1 : 0;
      var stackShift = stackPos > 1 ? (stackPos - 1) * ROW_STEP : 0;
      var stackStart = -1, heroStart = nodes.length;
      if (this.view === "home") {
        // Hero Info Block (left-aligned above Continue Watching)
        var heroEyebrow = hero ? hero.eyebrow : "HOME";
        var heroTitle = hero ? hero.title : "Welcome Home";
        var heroSub = hero ? hero.heroLine : "Your apps, inputs, and shows in one place.";
        var logoUrl = hero && this.heroLogos[hero.key];

        nodes.push(text("hero-eye", 64, 132, 1100, 30, 20, heroEyebrow, {
          color: accent, fontWeight: "700", letterSpacing: px(2.6)
        }));
        if (logoUrl) {
          nodes.push(h("div", {
            key: "hero-logo",
            style: box(64, 170, 640, 150, {
              backgroundImage: "url(\"" + logoUrl + "\")",
              backgroundSize: "contain",
              backgroundPosition: "left bottom",
              backgroundRepeat: "no-repeat"
            })
          }));
        } else {
          nodes.push(text("hero-title", 64, 196, 1100, 110, 84, heroTitle, {
            fontWeight: "800", letterSpacing: px(-2.0), lineHeight: px(96)
          }));
        }
        if (hero && hero.meta) {
          nodes.push(text("hero-meta", 64, 332, 1100, 34, 24, hero.meta, {
            color: "rgba(244,245,247,0.92)", fontWeight: "600", letterSpacing: px(0.3)
          }));
        }
        nodes.push(h("div", {
          key: "hero-sub",
          style: box(64, hero && hero.meta ? 374 : 336, 860, 72, {
            fontSize: px(23), lineHeight: px(34), color: "rgba(244,245,247,0.78)",
            overflow: "hidden", display: "-webkit-box", WebkitLineClamp: "2", WebkitBoxOrient: "vertical"
          })
        }, [heroSub]));
        if (hero && hero.progress > 0) {
          var doneBy = formatDoneBy(hero.minutesLeft, this.now.getTime());
          nodes.push(h("div", {
            key: "hero-prog-track",
            style: box(64, 412, 220, 7, { borderRadius: px(4), backgroundColor: "rgba(255,255,255,0.24)", overflow: "hidden" })
          }, [
            h("div", {
              style: { width: Math.round(hero.progress * 100) + "%", height: "100%", backgroundColor: accent, borderRadius: px(4) }
            })
          ]));
          nodes.push(text("hero-rem", 300, 400, 540, 32, 22, hero.remainingLine + (doneBy ? " · done by " + doneBy : ""), {
            color: "rgba(244,245,247,0.82)"
          }));
        } else if (hero && hero.minutesLeft) {
          var est = formatDoneBy(hero.minutesLeft, this.now.getTime());
          nodes.push(text("hero-est", 64, 400, 600, 32, 22, formatDuration(hero.minutesLeft) + (est ? " · done by " + est : ""), {
            color: "rgba(244,245,247,0.78)"
          }));
        }

        if (this.remoteQr) {
          nodes.push(h("div", {
            key: "remote-qr",
            style: box(1616, 112, 256, 104, {
              borderRadius: px(18), backgroundColor: "rgba(12,14,20,0.55)", border: px(1) + " solid rgba(255,255,255,0.10)"
            })
          }, [
            text("q1", 18, 26, 130, 26, 19, "Phone remote", { fontWeight: "700", color: "rgba(244,245,247,0.92)" }),
            text("q2", 18, 52, 130, 24, 16, "Scan to control", { color: "rgba(244,245,247,0.58)" }),
            h("div", {
              key: "qimg",
              style: box(160, 12, 80, 80, {
                backgroundColor: "#fff", borderRadius: px(8), backgroundImage: "url(\"" + this.remoteQr + "\")",
                backgroundSize: px(74) + " " + px(74), backgroundPosition: "center center", backgroundRepeat: "no-repeat"
              })
            })
          ]));
        }
        var heroNodes = nodes.splice(heroStart);
        nodes.push(h("div", {
          key: "hero-wrap", attrs: { "class": "veil-fade" },
          style: box(0, 0, 1920, 1080, { opacity: stackShift > 0 ? "0" : "1" })
        }, heroNodes));
        stackStart = nodes.length;

        // Card rows: Continue watching / picks, New movies, New series.
        var cW = 368, cH = 207, wStep = cW + 24, visible = 4;
        (this.rows || []).forEach(function (row, r) {
          var top = ROW_TOP + r * ROW_STEP;
          var onRow = vm.zone === "watch" && vm.rowIdx === r;
          var list = row.items;
          var wActive = onRow ? vm.index : (((vm._rowPos || {})[r]) || 0);
          var cnt = onRow && list.length > 1 ? ((wActive + 1) + " / " + list.length) : "";
          nodes.push(text("rh-" + row.id, 64, top, 1200, 36, 27, row.title, { fontWeight: "700", letterSpacing: px(0.2) }));
          if (cnt) nodes.push(text("rc-" + row.id, 1600, top, 256, 36, 22, cnt, { color: muted, textAlign: "right", fontVariantNumeric: "tabular-nums" }));
          var xs = [], ws = [], xAt = 0;
          list.forEach(function (it) { var w = it.posterArt ? 138 : cW; xs.push(xAt); ws.push(w); xAt += w + 24; });
          var maxOff = Math.max(0, xAt - 24 - 1792);
          var wOffset = Math.max(0, Math.min(maxOff, wActive > 0 ? xs[wActive] - (ws[wActive - 1] + 24) : 0));
          vm._artSeen = vm._artSeen || {};
          var nearView = Math.abs(r - (stackPos > 0 ? stackPos - 1 : 0)) <= 2;
          var cards = list.map(function (it, i) {
            if (!nearView || i < wActive - 3 || i > wActive + 9) return null;
            var focused = onRow && vm.index === i;
            var cW = ws[i];
            var showArt = it.thumb && (vm._artSeen[it.key] || Math.abs(i - wActive) <= visible + 4);
            if (showArt) vm._artSeen[it.key] = 1;
            var logo = vm.heroLogos[it.key];
            var inner = [h("div", {
              key: "shade",
              style: box(0, cH * 0.40, cW, cH * 0.60, { backgroundImage: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.80) 100%)" })
            })];
            if (it.posterArt) {
              // The poster carries its own title.
            } else if (logo) {
              inner.push(h("div", {
                key: "logo",
                style: box(18, cH - 84, 210, 64, {
                  backgroundImage: "url(\"" + logo + "\")", backgroundSize: "contain",
                  backgroundRepeat: "no-repeat", backgroundPosition: "left bottom"
                })
              }));
            } else {
              inner.push(text("ct", 18, cH - 52, cW - 36, 36, 25, it.title, { fontWeight: "800", textShadow: "0 2px 6px rgba(0,0,0,0.6)" }));
            }
            if (it.progress > 0) {
              inner.push(h("div", { key: "pt", style: box(18, cH - 12, cW - 36, 5, { borderRadius: px(3), backgroundColor: "rgba(255,255,255,0.30)" }) }, [
                h("div", { style: { width: Math.round(it.progress * 100) + "%", height: "100%", backgroundColor: accent, borderRadius: px(3) } })
              ]));
            }
            var card = h("div", {
              key: "card",
              attrs: { "class": "veil-card" + (focused ? " veil-card-on" : "") },
              style: box(0, 0, cW, cH, {
                borderRadius: px(16), overflow: "hidden",
                backgroundColor: "#262a35",
                backgroundImage: showArt ? "url(\"" + it.thumb + "\")" : "none",
                backgroundSize: "cover", backgroundRepeat: "no-repeat", backgroundPosition: "center center",
                border: px(4) + " solid " + (focused ? ink : "transparent"),
                transform: focused ? "translateY(" + px(-6) + ") scale(1.07)" : "translateY(0) scale(1)"
              })
            }, inner);
            return button("wp-" + row.id + "-" + it.key, it.title, xs[i], 0, cW, cH, focused, function () {
              vm.zone = "watch"; vm.rowIdx = r; vm.index = i; vm.select();
            }, [card]);
          }).filter(Boolean);
          nodes.push(h("div", {
            key: "row-vp-" + row.id,
            style: box(0, top + 36, 1920, 252, { overflow: "hidden" })
          }, [
            h("div", {
              key: "row-track-" + row.id,
              attrs: { "class": "veil-track" },
              style: box(64, 20, 1840, cH + 20, { overflow: "visible", transform: "translateX(" + px(-wOffset) + ")" })
            }, cards)
          ]));
        });
      }

      // 5. Apps Dock (Home bottom row + Apps/Edit/Reorder views)
      if (appView) {
        var appItems = this.view === "home" ? this.shelf() : this.list();
        var appSelected = this.zone === "shelf" ? this.index : (this.appIndex || 0);
        var selectedApp = appItems[appSelected];
        var dockTop = this.view === "home" ? 470 : 168;
        var dockLabel = this.view === "apps" ? "All Apps"
          : this.view === "edit" ? "Choose Favorites · OK toggles"
          : this.view === "reorder" ? "Arrange Favorites · OK grabs, Arrows move"
          : "Apps";
        var appHint = selectedApp ? (" · " + appDisplayName(selectedApp) + (this.moving ? " (Moving)" : "")) : "";
        nodes.push(text("apps-hdr", 64, dockTop, 1600, 38, 27, dockLabel + appHint, { fontWeight: "700" }));

        if (this.view === "home" || this.view === "reorder") {
          var step = 336, offset = Math.max(0, Math.min(Math.max(0, (appItems.length - 5) * step), Math.max(0, (appSelected - 2) * step)));
          var tileNodes = appItems.map(function (app, i) {
            var focused = vm.zone === "shelf" && vm.index === i;
            var label = appDisplayName(app), art = vm.tileArtwork(app);
            var isWide = art && art.wide;
            var visual = box(8, 12, 308, 173, {
              borderRadius: px(24),
              backgroundColor: appColor(label),
              backgroundImage: isWide ? "url(\"" + art.src + "\")" : "none",
              backgroundSize: "cover",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "center center",
              border: px(3) + " solid " + (focused ? ink : "rgba(255,255,255,0.14)"),
              transform: focused ? "translateY(" + px(-8) + ") scale(1.05)" : "translateY(0) scale(1)"
            });
            var tileInner = [];
            if (art && !isWide) {
              tileInner.push(h("div", {
                key: "ic",
                style: box(104, 22, 100, 100, {
                  borderRadius: px(22),
                  backgroundImage: "url(\"" + art.src + "\")",
                  backgroundSize: "contain",
                  backgroundPosition: "center center",
                  backgroundRepeat: "no-repeat"
                })
              }));
              tileInner.push(text("lbl", 14, 130, 280, 32, 23, label, { textAlign: "center", fontWeight: "700" }));
            }
            var content = [h("div", { key: "vis", attrs: { "class": "veil-tile" }, style: visual }, tileInner)];
            if (!art) content.push(text("lbl", 20, 76, 284, 42, 30, label, { textAlign: "center", fontWeight: "700" }));
            if (focused) {
              content.push(h("div", {
                key: "acc-bar",
                style: box(130, 198, 64, 5, { borderRadius: px(3), backgroundColor: accent })
              }));
            }
            return button("app-" + app.appId, label, i * step, 0, 324, 214, focused, function () {
              vm.zone = "shelf"; vm.index = i; vm.select();
            }, content);
          });
          nodes.push(h("div", {
            key: "dock-vp",
            style: box(0, dockTop + 44, 1920, 256, { overflow: "hidden" })
          }, [
            h("div", {
              key: "dock-track",
              attrs: { "class": "veil-track" },
              style: box(56, 10, 1840, 228, {
                overflow: "visible",
                transform: "translateX(" + px(-offset) + ")"
              })
            }, tileNodes)
          ]));
        } else {
          // 5-column scrollable grid for All Apps / Edit
          var gridRowOffset = Math.max(0, Math.floor(appSelected / 5) - 2) * 230;
          var gridNodes = appItems.map(function (app, i) {
            var focused = vm.zone === "shelf" && vm.index === i;
            var label = appDisplayName(app), art = vm.tileArtwork(app);
            var isWide = art && art.wide;
            var col = i % 5, row = Math.floor(i / 5);
            var isFav = vm.view === "edit" && vm.shelf().some(function (a) { return String(a.appId) === String(app.appId); });
            var gx = 64 + col * 364, gy = 16 + row * 230;
            var vis = box(0, 0, 344, 194, {
              borderRadius: px(24),
              backgroundColor: appColor(label),
              backgroundImage: isWide ? "url(\"" + art.src + "\")" : "none",
              backgroundSize: "cover",
              backgroundPosition: "center center",
              border: px(3) + " solid " + (focused ? ink : "rgba(255,255,255,0.14)"),
              transform: focused ? "scale(1.04)" : "scale(1)"
            });
            var tileInner = [];
            if (art && !isWide) {
              tileInner.push(h("div", {
                key: "ic",
                style: box(120, 26, 104, 104, {
                  borderRadius: px(22),
                  backgroundImage: "url(\"" + art.src + "\")",
                  backgroundSize: "contain",
                  backgroundPosition: "center center",
                  backgroundRepeat: "no-repeat"
                })
              }));
              tileInner.push(text("lbl", 14, 142, 316, 34, 24, label, { textAlign: "center", fontWeight: "700" }));
            }
            var ch = [h("div", { key: "vis", style: vis }, tileInner)];
            if (!art) ch.push(text("lbl", 16, 76, 312, 42, 30, label, { textAlign: "center", fontWeight: "700" }));
            if (isFav) ch.push(text("chk", 290, 12, 40, 36, 28, "✓", { textAlign: "center", color: accent, fontWeight: "800" }));
            return button("grid-" + app.appId, label, gx, gy, 344, 194, focused, function () {
              vm.zone = "shelf"; vm.index = i; vm.select();
            }, ch);
          });
          nodes.push(h("div", {
            key: "grid-vp",
            style: box(0, dockTop + 40, 1920, 790, { overflow: "hidden" })
          }, [
            h("div", {
              key: "grid-track",
              attrs: { "class": "veil-track" },
              style: box(0, 0, 1920, 790, {
                overflow: "visible",
                transform: "translateY(" + px(-gridRowOffset) + ")"
              })
            }, gridNodes)
          ]));
        }
      } else {
        // Utility Views (Inputs 4-col grid, TV, Preferences, About, Wallpaper, Saver)
        var items = this.list();
        var title = {
          inputs: "Inputs", tv: "TV", prefs: "Home Preferences",
          about: "About Home · VIDAA", backgrounds: "Wallpaper", savers: "Screen Saver"
        }[this.view] || "";
        nodes.push(text("util-title", 64, 152, 1500, 74, 58, title, { fontWeight: "700" }));
        items.forEach(function (item, i) {
          var label = typeof item === "string" ? item : vm.sourceName(item);
          var focused = vm.zone === "shelf" && vm.index === i;
          var isInputs = vm.view === "inputs";
          var x = isInputs ? 64 + (i % 4) * 452 : 64;
          var y = isInputs ? 268 + Math.floor(i / 4) * 150 : 254 + i * 86;
          var w = isInputs ? 426 : 960, ht = isInputs ? 124 : 72;
          var ch = [text("lbl", 28, 0, w - 56, ht, isInputs ? 34 : 29, label, {
            color: focused ? darkInk : ink, fontWeight: focused ? "700" : "500"
          })];
          nodes.push(button("util-" + i, label, x, y, w, ht, focused, function () {
            vm.zone = "shelf"; vm.index = i; vm.select();
          }, ch, {
            borderRadius: px(32),
            backgroundColor: focused ? ink : glass,
            border: px(1) + " solid " + (focused ? "transparent" : line),
            transform: focused ? "translateY(0) scale(1.02)" : "translateY(0) scale(1)"
          }));
        });
      }

      if (this.view === "home" && stackStart >= 0) {
        var stackNodes = nodes.splice(stackStart);
        nodes.push(h("div", {
          key: "home-stack", attrs: { "class": "veil-track" },
          style: box(0, 0, 1920, 1080, { overflow: "visible", transform: "translateY(" + px(-stackShift) + ")" })
        }, stackNodes));
      }

      if (this.picker) {
        var pk = this.picker, pW = 820, pH = 170 + pk.options.length * 88, pX = (1920 - pW) / 2, pY = Math.max(80, (1080 - pH) / 2);
        var pNodes = [
          text("pk-t", 40, 32, pW - 80, 44, 34, pk.item.title, { fontWeight: "800" }),
          text("pk-s", 40, 84, pW - 80, 30, 20, pk.status || "Choose where to watch", { color: muted })
        ];
        pk.options.forEach(function (o, i) {
          var on = i === pk.index;
          pNodes.push(h("div", {
            key: "pk-o" + i,
            style: box(32, 132 + i * 88, pW - 64, 76, {
              borderRadius: px(16), backgroundColor: on ? ink : "rgba(255,255,255,0.07)", color: on ? darkInk : ink
            })
          }, [
            text("l", 24, 10, pW - 120, 34, 27, o.label, { fontWeight: "700", color: on ? darkInk : ink }),
            text("n", 24, 44, pW - 120, 24, 18, o.note || "", { color: on ? "rgba(0,0,0,0.6)" : muted })
          ]));
        });
        nodes.push(h("div", { key: "pk-scrim", style: box(0, 0, 1920, 1080, { backgroundColor: "rgba(0,0,0,0.55)" }) }));
        nodes.push(h("div", { key: "pk", style: box(pX, pY, pW, pH, { borderRadius: px(24), backgroundColor: "#161922", border: px(1) + " solid rgba(255,255,255,0.12)" }) }, pNodes));
      }

      // 6. Trakt QR / Device-Code Pairing Modal (pure DOM, zero canvas!)
      if (this.traktModal) {
        var m = this.traktModal, qrNodes = [];
        if (m.qrMatrix) {
          var qSize = m.qrMatrix.length, cell = Math.floor(240 / qSize), pad = Math.floor((264 - qSize * cell) / 2);
          for (var r = 0; r < qSize; r++) {
            for (var cl = 0; cl < qSize; cl++) {
              if (m.qrMatrix[r][cl]) {
                qrNodes.push(h("div", {
                  key: "q-" + r + "-" + cl,
                  style: box(pad + cl * cell, pad + r * cell, cell, cell, { backgroundColor: "#111318" })
                }));
              }
            }
          }
        }
        nodes.push(h("div", {
          key: "trakt-overlay",
          attrs: { role: "dialog", "aria-modal": "true" },
          style: box(0, 0, 1920, 1080, { backgroundColor: "rgba(0,0,0,0.74)", zIndex: "50" })
        }, [
          h("div", {
            style: box(520, 240, 880, 580, {
              borderRadius: px(32), backgroundColor: theme.sheet, border: px(1) + " solid " + line,
              boxShadow: "0 24px 60px rgba(0,0,0,0.65)"
            })
          }, [
            text("tm-eye", 56, 44, 500, 26, 15, "TRAKT DEVICE SIGN-IN", { color: accent, fontWeight: "700", letterSpacing: px(2) }),
            text("tm-h", 56, 76, 500, 48, 38, "Continue Watching", { fontWeight: "800" }),
            text("tm-url", 56, 146, 480, 32, 22, "1. Visit " + m.verificationUrl, { color: muted }),
            text("tm-code-lbl", 56, 200, 480, 26, 18, "2. Enter activation code:", { color: muted }),
            text("tm-code", 56, 236, 480, 74, 54, m.userCode, { fontWeight: "800", letterSpacing: px(6), color: accent }),
            text("tm-st", 56, 336, 480, 64, 18, m.status, { whiteSpace: "normal", lineHeight: px(26), color: ink }),
            button("tm-cancel", "Cancel", 56, 474, 220, 54, true, function () {
              clearTimeout(vm._traktPoll); vm.traktModal = null;
            }, [
              h("div", {
                style: { width: "100%", height: "100%", borderRadius: px(27), backgroundColor: ink, color: darkInk, fontSize: px(20), fontWeight: "700", lineHeight: px(54), textAlign: "center" }
              }, ["Cancel (Back)"])
            ]),
            h("div", {
              key: "qr-box",
              style: box(556, 148, 264, 264, { borderRadius: px(18), backgroundColor: "#ffffff" })
            }, qrNodes)
          ])
        ]));
      }

      if (this.status && /failed|error|nicht/i.test(this.status)) {
        nodes.push(text("status", 500, 1026, 1356, 28, 19, this.status, { textAlign: "right", color: "#ffd9b8" }));
      }
      return h("div", {
        attrs: { id: "owner-native-home" },
        style: {
          position: "absolute", left: "0", top: "0", width: "100%", height: "100%",
          overflow: "hidden", backgroundColor: playingWallpaper ? "transparent" : theme.bg,
          fontFamily: "Arial, Helvetica, sans-serif", color: ink
        }
      }, nodes);
    };
    return c;
  };
})(self);
