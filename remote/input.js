/* Veil remote input: lets the laptop/phone remote page type into and steer this
   web app. Messages arrive from ctrl.js over ws://127.0.0.1:11471/ws/input. */
(function () {
  if (window.__veilInput) return; window.__veilInput = 1;
  var KEYS = { UP: [38, "ArrowUp"], DOWN: [40, "ArrowDown"], LEFT: [37, "ArrowLeft"], RIGHT: [39, "ArrowRight"],
    OK: [13, "Enter"], BACK: [27, "Escape"], PLAYPAUSE: [179, "MediaPlayPause"], DEL: [8, "Backspace"] };
  function active() { return document.visibilityState !== "hidden"; }
  function field() {
    var a = document.activeElement;
    if (a && (/^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(button|checkbox|radio|submit|range)$/i.test(a.type || ""))) return a;
    var all = document.querySelectorAll('input[type="search"],input[type="text"],input:not([type]),input[type="url"],input[type="email"],input[type="password"],textarea');
    for (var i = 0; i < all.length; i++) { var r = all[i].getBoundingClientRect(); if (r.width > 0 && r.height > 0) return all[i]; }
    return null;
  }
  function setVal(el, v) {
    var proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var d = Object.getOwnPropertyDescriptor(proto, "value");
    if (d && d.set) d.set.call(el, v); else el.value = v;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function key(name, target) {
    var k = KEYS[name]; if (!k) return;
    var t = target || document.activeElement || document.body;
    ["keydown", "keyup"].forEach(function (type) {
      var e = new KeyboardEvent(type, { bubbles: true, cancelable: true, key: k[1], code: k[1] });
      try { Object.defineProperty(e, "keyCode", { get: function () { return k[0]; } }); Object.defineProperty(e, "which", { get: function () { return k[0]; } }); } catch (_) {}
      t.dispatchEvent(e);
    });
  }
  function onMsg(m) {
    if (!m || !active()) return;
    if (m.type === "rkey") { key(m.key); return; }
    if (m.type !== "rtext") return;
    var el = field(); if (!el) return;
    if (document.activeElement !== el) { try { el.focus(); } catch (_) {} }
    setVal(el, String(m.text || ""));
    if (m.submit) { key("OK", el); if (el.form && el.form.requestSubmit) { try { el.form.requestSubmit(); } catch (_) {} } }
  }
  function connect() {
    if (typeof WebSocket !== "function") return;
    try {
      var ws = new WebSocket("ws://127.0.0.1:11471/ws/input");
      ws.onmessage = function (e) { try { onMsg(JSON.parse(e.data || "{}")); } catch (_) {} };
      ws.onclose = function () { setTimeout(connect, 3000); };
    } catch (_) { setTimeout(connect, 5000); }
  }
  connect();

  /* Continue watching for the home screen: each app keeps its progress in its own
     storage, so the app reports it while open. Nuvio (8098) and AIOStreams (8097). */
  var CTRL = "http://127.0.0.1:11471";
  function post(path, body) {
    try { var x = new XMLHttpRequest(); x.open("POST", CTRL + path, true); x.setRequestHeader("Content-Type", "application/json"); x.send(JSON.stringify(body)); } catch (_) {}
  }
  function readJson(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (_) { return null; } }
  var port = String(location.port || "");
  var lastSent = "";
  function send(app, items) {
    var body = JSON.stringify(items);
    if (body === lastSent) return;
    lastSent = body;
    post("/api/app-cw", { app: app, items: items });
  }
  function nuvioCw() {
    var list = readJson("watchProgressItems");
    if (!Array.isArray(list)) return;
    var seen = {}, out = [];
    list.slice().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); }).forEach(function (p) {
      if (!p || !/^tt\d+$/.test(String(p.contentId || "")) || seen[p.contentId] || out.length >= 15) return;
      var d = Number(p.durationMs || 0), pos = Number(p.positionMs || 0);
      if (!(d > 0) || pos / d < 0.02) return;
      seen[p.contentId] = 1;
      if (pos / d > 0.95) return;
      out.push({ imdbId: p.contentId, type: /series|tv|show/.test(p.contentType || "") ? "series" : "movie",
        season: p.season, episode: p.episode, positionMs: pos, durationMs: d, updatedAt: p.updatedAt || 0,
        name: p.name || p.title || "", poster: p.poster || "", backdrop: p.background || p.backdrop || "" });
    });
    send("nuvio", out);
  }
  function aioServer() {
    var c = readJson("jellyfin_credentials"), list = (c && c.Servers) || [];
    var cur = readJson("aiostreams-web-server");
    var s = list.filter(function (x) { return x && x.ManualAddress === cur; })[0] || list[0];
    return s && s.AccessToken && s.UserId ? s : null;
  }
  function aioGet(s, path, cb) {
    var x = new XMLHttpRequest();
    x.open("GET", s.ManualAddress.replace(/\/+$/, "") + path, true);
    x.setRequestHeader("Authorization", 'MediaBrowser Token="' + s.AccessToken + '"');
    x.onload = function () { var j = null; try { j = JSON.parse(x.responseText); } catch (_) {} cb(x.status, j); };
    x.onerror = function () { cb(0, null); };
    x.send();
  }
  function aioCw() {
    var s = aioServer(); if (!s) return;
    aioGet(s, "/UserItems/Resume?userId=" + encodeURIComponent(s.UserId) + "&Limit=20&MediaTypes=Video&Fields=ProviderIds", function (code, j) {
      if (code !== 200 || !j) return;
      var base = s.ManualAddress.replace(/\/+$/, "");
      var seenShow = {};
      var out = (j.Items || []).filter(function (it) {
        var k = it.Type === "Episode" && it.SeriesId ? it.SeriesId : it.Id;
        if (seenShow[k]) return false;
        seenShow[k] = 1;
        return true;
      }).map(function (it) {
        var ud = it.UserData || {}, ids = it.ProviderIds || {}, isEp = it.Type === "Episode";
        var seriesImdb = it.SeriesProviderIds && it.SeriesProviderIds.Imdb;
        return { aioId: isEp && it.SeriesId ? it.SeriesId : it.Id, playId: it.Id,
          imdbId: (isEp ? seriesImdb : ids.Imdb) || ids.Imdb || "", type: isEp ? "series" : "movie",
          name: isEp ? (it.SeriesName || it.Name) : it.Name, episodeTitle: isEp ? it.Name : "",
          season: it.ParentIndexNumber, episode: it.IndexNumber,
          positionMs: Math.round((ud.PlaybackPositionTicks || 0) / 1e4), durationMs: Math.round((it.RunTimeTicks || 0) / 1e4),
          updatedAt: Date.parse(ud.LastPlayedDate || "") || 0,
          backdrop: it.BackdropImageTags && it.BackdropImageTags.length ? base + "/Items/" + it.Id + "/Images/Backdrop?maxWidth=780" :
            (it.ParentBackdropItemId ? base + "/Items/" + it.ParentBackdropItemId + "/Images/Backdrop?maxWidth=780" : ""),
          poster: base + "/Items/" + (isEp && it.SeriesId ? it.SeriesId : it.Id) + "/Images/Primary?maxHeight=330" };
      });
      send("aiostreams", out);
    });
  }
  /* The home screen opens AIOStreams with ?veilOpen=<imdb>|<movie|series>|<title>:
     find that title here and show its page, else search for it. */
  function aioOpen() {
    var m = /[?&]veilOpen=([^&#]*)/.exec(location.search || ""); if (!m) return;
    var parts = decodeURIComponent(m[1]).split("|"), imdb = parts[0], type = parts[1], title = parts.slice(2).join("|");
    try { history.replaceState(null, "", location.pathname + location.hash); } catch (_) {}
    var tries = 0;
    (function go() {
      var s = aioServer();
      if (!s) { if (++tries < 20) setTimeout(go, 500); else location.hash = "/search?q=" + encodeURIComponent(title); return; }
      aioGet(s, "/Items?userId=" + encodeURIComponent(s.UserId) + "&Recursive=true&Limit=10&Fields=ProviderIds&IncludeItemTypes=" +
        (type === "series" ? "Series" : "Movie") + "&searchTerm=" + encodeURIComponent(title), function (code, j) {
        var items = (code === 200 && j && j.Items) || [];
        var hit = items.filter(function (it) { return it.ProviderIds && it.ProviderIds.Imdb === imdb; })[0] || (imdb ? null : items[0]);
        location.hash = hit ? "/item/" + hit.Id : "/search?q=" + encodeURIComponent(title);
      });
    })();
  }
  /* Tell ctrl when this app is on screen, so phone typing comes here (and goes
     to the TV keyboard path when another app such as YouTube is in front). */
  var appName = port === "8098" ? "nuvio" : port === "8097" ? "aiostreams" : port === "8099" ? "jellyfin" : port === "11472" ? "stremio" : "app";
  function vis() { post("/api/app-vis", { app: appName, visible: active() }); }
  vis();
  document.addEventListener("visibilitychange", vis);
  setInterval(function () { if (active()) vis(); }, 8000);
  window.addEventListener("pagehide", function () { post("/api/app-vis", { app: appName, visible: false }); });

  if (port === "8098") {
    setTimeout(nuvioCw, 4000);
    setInterval(function () { if (active()) nuvioCw(); }, 20000);
    window.addEventListener("pagehide", nuvioCw);
  } else if (port === "8097") {
    aioOpen();
    setTimeout(aioCw, 6000);
    setInterval(function () { if (active()) aioCw(); }, 45000);
    window.addEventListener("pagehide", aioCw);
  }
})();
