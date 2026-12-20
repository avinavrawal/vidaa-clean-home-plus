const http = require("http");
const net = require("net");
const https = require("https");
const tls = require("tls");
const crypto = require("crypto");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const DIR = "/var/local/alvidaa/stremio-server";
const APPDATA = path.join(DIR, "appdata");
const CONFIG_FILE = path.join(DIR, "config.json");
const PLAYBACK_FILE = path.join(APPDATA, "last-played.json");
const SYNC_FILE = path.join(APPDATA, "stremio-sync.json");
const NODE = "/opt/pkgs/tv.vidaa.app.phoenix/bin/phoenix";
const LD = "/usr/local/lib:/usr/local/lib/:/opt/lib:/lib:/basic/lib:/vendor/lib:/vendor/lib/playready:/vendor/lib/appipc:/vendor/lib/utopia:/vendor/lib/utopia/mi_ipc_client:/vendor/lib/directfb:/vendor/lib/WVCENC:/vendor/lib/marlin";

const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const wsClients = new Set();
let srv = null;
let stopTimer = null;

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (_) { return fallback; }
}
function writeJson(file, data) {
  try { fs.writeFileSync(file, JSON.stringify(data, null, 2)); } catch (_) {}
}

// Fallback rule: default cleanly to "theater" (VIDAA remote + direct-play codecs); allow toggle via env/config
function getUiMode() {
  const env = (process.env.STREMIO_UI_MODE || "").toLowerCase();
  if (env === "web" || env === "theater") return env;
  const cfg = readJson(CONFIG_FILE, {});
  return cfg.uiMode === "web" ? "web" : "theater";
}

function isRunning() {
  return Boolean(srv && srv.exitCode === null && !srv.killed);
}

function startServer() {
  if (stopTimer) { clearTimeout(stopTimer); stopTimer = null; }
  if (isRunning()) return false;
  let logFd = "ignore";
  try { logFd = fs.openSync(DIR + "/server.log", "w"); } catch (_) {}
  const child = spawn(NODE, ["--max-old-space-size=96", DIR + "/server.js"], {
    env: Object.assign({}, process.env, { LD_LIBRARY_PATH: LD, APP_PATH: APPDATA, NO_CORS: "1" }),
    stdio: ["ignore", logFd, logFd]
  });
  if (typeof logFd === "number") { try { fs.closeSync(logFd); } catch (_) {} }
  srv = child;
  child.on("exit", () => { if (srv === child) srv = null; });
  child.on("error", () => { if (srv === child) srv = null; });
  return true;
}

function stopServer() {
  if (stopTimer) clearTimeout(stopTimer);
  stopTimer = setTimeout(() => {
    stopTimer = null;
    if (!srv) return;
    const p = srv;
    srv = null;
    try { p.kill("SIGTERM"); } catch (_) {}
    setTimeout(() => { try { process.kill(p.pid, 0); p.kill("SIGKILL"); } catch (_) {} }, 2500);
  }, 4000);
}

let playbackCache = readJson(PLAYBACK_FILE, []);
if (!Array.isArray(playbackCache)) playbackCache = [];
let syncState = readJson(SYNC_FILE, { authKey: "", library: [] });
if (!syncState || typeof syncState !== "object") syncState = { authKey: "", library: [] };

function recordPlayback(entry) {
  if (!entry || !entry.itemId) return null;
  const item = {
    itemId: String(entry.itemId),
    videoId: entry.videoId ? String(entry.videoId) : String(entry.itemId),
    streamUrl: entry.streamUrl ? String(entry.streamUrl) : "",
    timeOffset: Math.max(0, Number(entry.timeOffset) || 0),
    duration: Math.max(0, Number(entry.duration) || 0),
    type: entry.type || "movie",
    name: entry.name || "Untitled",
    poster: entry.poster || "",
    _mtime: Number(entry._mtime) || Date.now()
  };
  playbackCache = [item].concat(playbackCache.filter(x => x && x.itemId !== item.itemId)).slice(0, 20);
  writeJson(PLAYBACK_FILE, playbackCache);
  return item;
}

function wsEncodeText(str) {
  const payload = Buffer.from(str, "utf8");
  const len = payload.length;
  let hdr;
  if (len < 126) {
    hdr = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    hdr = Buffer.alloc(4);
    hdr[0] = 0x81; hdr[1] = 126; hdr.writeUInt16BE(len, 2);
  } else {
    hdr = Buffer.alloc(10);
    hdr[0] = 0x81; hdr[1] = 127; hdr.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([hdr, payload]);
}

function wsBroadcast(obj) {
  const frame = wsEncodeText(JSON.stringify(obj));
  let sent = 0;
  for (const sock of wsClients) {
    if (sock.destroyed || !sock.writable) { wsClients.delete(sock); continue; }
    try { sock.write(frame); sent++; } catch (_) { wsClients.delete(sock); }
  }
  return sent;
}

// Clean VIDAA MQTT bridge (36669): dynamic Toshiba/VIDAA auth + token persistence + pairing + text input
const TOKENS_FILE = path.join(APPDATA, "mqtt_tokens.json");
let pairSession = null;

function mqttEncodeStr(str) {
  const b = Buffer.from(String(str), "utf8");
  const h = Buffer.alloc(2); h.writeUInt16BE(b.length, 0);
  return Buffer.concat([h, b]);
}
function mqttPacket(type, body) {
  let len = body.length, enc = [];
  do { let d = len % 128; len = Math.floor(len / 128); if (len > 0) d |= 128; enc.push(d); } while (len > 0);
  return Buffer.concat([Buffer.from([type].concat(enc)), body]);
}
function mqttConnectPkt(clientId, username, password) {
  let flags = 0x02;
  const parts = [mqttEncodeStr("MQTT"), Buffer.from([4, 0, 0, 240]), mqttEncodeStr(clientId)];
  if (username) { flags |= 0x80; parts.push(mqttEncodeStr(username)); }
  if (password) { flags |= 0x40; parts.push(mqttEncodeStr(password)); }
  parts[1][1] = flags;
  return mqttPacket(0x10, Buffer.concat(parts));
}
function mqttSubscribePkt(pktId, topics) {
  const head = Buffer.alloc(2); head.writeUInt16BE(pktId, 0);
  const body = Buffer.concat([head].concat(topics.map(t => Buffer.concat([mqttEncodeStr(t), Buffer.from([0])]))));
  return mqttPacket(0x82, body);
}
function mqttPubPkt(topic, payload) {
  return mqttPacket(0x30, Buffer.concat([mqttEncodeStr(topic), Buffer.from(String(payload || ""), "utf8")]));
}
function parseMqttPackets(buf, onPkt) {
  let off = 0;
  while (off + 2 <= buf.length) {
    const hdr = buf[off];
    let mult = 1, rlen = 0, i = off + 1;
    while (i < buf.length) {
      const b = buf[i++]; rlen += (b & 0x7f) * mult; mult *= 128;
      if (!(b & 0x80)) break;
    }
    if (i + rlen > buf.length) break;
    const body = buf.slice(i, i + rlen);
    const type = hdr & 0xf0;
    if (type === 0x30 && body.length >= 2) {
      const tlen = body.readUInt16BE(0);
      if (2 + tlen <= body.length) {
        onPkt(type, body.slice(2, 2 + tlen).toString("utf8"), body.slice(2 + tlen).toString("utf8"), body);
      }
    } else {
      onPkt(type, "", "", body);
    }
    off = i + rlen;
  }
  return buf.slice(off);
}
function findMqttCerts() {
  const cands = [
    [process.env.VIDAA_MQTT_CERT || "", process.env.VIDAA_MQTT_KEY || ""],
    ["/var/local/alvidaa/stremio-server/vidaa_cert.pem", "/var/local/alvidaa/stremio-server/vidaa_key.pem"],
    ["/var/local/alvidaa/stremio-server/rcm_certchain_pem.cer", "/var/local/alvidaa/stremio-server/rcm_pem_privkey.pkcs8"],
    ["/var/local/alvidaa/stremio-server/certs/rcm_certchain_pem.cer", "/var/local/alvidaa/stremio-server/certs/rcm_pem_privkey.pkcs8"]
  ];
  for (const [c, k] of cands) { if (c && k && fs.existsSync(c) && fs.existsSync(k)) return { certPath: c, keyPath: k }; }
  return null;
}
function getTvMac() {
  for (const iface of ["wlan0", "eth0"]) {
    try {
      const m = fs.readFileSync("/sys/class/net/" + iface + "/address", "utf8").trim().toUpperCase();
      if (/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(m)) return m;
    } catch (_) {}
  }
  return "BC:5C:17:7F:FD:EC";
}
function dynamicCreds(profile) {
  const mac = getTvMac();
  const brand = process.env.VIDAA_BRAND || "tos";
  const digest = crypto.createHash("md5").update("38D65DC30F45109A369A86FCE866A85B$" + mac).digest("hex").toUpperCase();
  const clientId = process.env.VIDAA_MQTT_CLIENT_ID || (mac + "$" + brand + "$" + digest.slice(0, 6) + "_vidaacommon_001");
  if (profile === "legacy") return { clientId, username: "hisenseservice", password: "multimqttservice" };
  const ts = Math.floor(Date.now() / 1000);
  const salt = profile === "modern" ? "h!i@s#$v%i^d&a*a" : "h*i&s%e!r^v0i1c9";
  const uVal = (profile === "modern" || profile === "middle") ? (BigInt(ts) ^ 6239759785777146216n).toString() : String(ts);
  const dsum = String(ts).split("").reduce((a, c) => a + Number(c), 0) % 10;
  const sh = crypto.createHash("md5").update(brand + dsum + salt).digest("hex").toUpperCase();
  const pw = crypto.createHash("md5").update(ts + "$" + sh.slice(0, 6)).digest("hex").toUpperCase();
  return { clientId, username: brand + "$" + uVal, password: pw };
}
function openMqttTls(cred, onReady, onMsg, onFail) {
  const certs = findMqttCerts();
  if (!certs) { onFail("mqtt_certs_missing"); return null; }
  const host = process.env.VIDAA_MQTT_HOST || "127.0.0.1";
  const port = Number(process.env.VIDAA_MQTT_PORT || 36669);
  let rx = Buffer.alloc(0), connected = false, finished = false;
  const sock = tls.connect({ host, port, cert: fs.readFileSync(certs.certPath), key: fs.readFileSync(certs.keyPath), rejectUnauthorized: false }, () => {
    sock.write(mqttConnectPkt(cred.clientId, cred.username, cred.password));
  });
  sock.setTimeout(8000, () => { if (!finished) { finished = true; try { sock.destroy(); } catch (_) {} onFail("mqtt_timeout"); } });
  sock.on("error", e => { if (!finished) { finished = true; onFail(e.message); } });
  sock.on("data", chunk => {
    rx = Buffer.concat([rx, chunk]);
    rx = parseMqttPackets(rx, (type, topic, payload, raw) => {
      if (type === 0x20 && raw.length >= 2) {
        const rc = raw[1];
        if (rc === 0) { connected = true; finished = true; onReady(sock); }
        else if (!finished) { finished = true; try { sock.end(); } catch (_) {} onFail("connack_refused_" + rc); }
      } else if (type === 0x30 && connected && onMsg) {
        onMsg(topic, payload);
      }
    });
  });
  return sock;
}
function startPairingSession(cb) {
  if (pairSession && pairSession.sock && !pairSession.sock.destroyed) {
    cb({ forwarded: false, reason: "pairing_pin_required", clientId: pairSession.cred.clientId, note: "PIN already requested; submit 4-digit PIN via POST /api/mqtt/pair" });
    return;
  }
  const profiles = ["modern", "middle", "standard", "legacy"];
  let idx = 0;
  function tryNext() {
    if (idx >= profiles.length) { cb({ forwarded: false, reason: "all_profiles_rejected" }); return; }
    const pname = profiles[idx++];
    const cred = dynamicCreds(pname);
    let done = false;
    const sock = openMqttTls(cred, s => {
      const base = "/remoteapp/mobile/" + cred.clientId + "/";
      s.write(mqttSubscribePkt(1, [
        base + "ui_service/data/authentication",
        base + "ui_service/data/authenticationcode",
        base + "ui_service/data/authenticationcodeclose",
        base + "platform_service/data/tokenissuance",
        base + "platform_service/data/gettoken"
      ]));
      setTimeout(() => {
        if (!s.destroyed) s.write(mqttPubPkt("/remoteapp/tv/ui_service/" + cred.clientId + "/actions/vidaa_app_connect", JSON.stringify({ app_version: 2, connect_result: 0, device_type: "Mobile App" })));
      }, 250);
      const ping=setInterval(()=>{if(!s.destroyed)s.write(Buffer.from([0xc0,0x00]));else clearInterval(ping);},15000); s.on("close",()=>clearInterval(ping)); pairSession = { sock: s, cred, onMsg: null, ping };
      setTimeout(() => {
        if (!done) { done = true; cb({ forwarded: false, reason: "pairing_pin_required", clientId: cred.clientId, profile: pname }); }
      }, 800);
    }, (t, p) => {
      if (pairSession && pairSession.onMsg) pairSession.onMsg(t, p);
    }, () => {
      if (!done) tryNext();
    });
    if (!sock) return;
  }
  tryNext();
}
function sendMqttPairPin(pin, customCid, cb) {
  const numPin = Number(String(pin).trim());
  if (!Number.isFinite(numPin)) { cb({ forwarded: false, reason: "invalid_pin" }); return; }
  function runWithSession(sess) {
    const cid = customCid || sess.cred.clientId;
    let done = false;
    const timer = setTimeout(() => {
      if (!done) { done = true; sess.onMsg = null; cb({ forwarded: false, reason: "pair_timeout" }); }
    }, 12000);
    sess.onMsg = (topic, payload) => {
      let data = {};
      try { data = JSON.parse(payload); } catch (_) {}
      if (topic.endsWith("/authenticationcode")) {
        if (Number(data.result) === 1) {
          sess.sock.write(mqttPubPkt("/remoteapp/tv/platform_service/" + cid + "/data/gettoken", JSON.stringify({ refreshtoken: "" })));
          sess.sock.write(mqttPubPkt("/remoteapp/tv/ui_service/" + cid + "/actions/authenticationcodeclose", ""));
        } else if (!done) {
          done = true; clearTimeout(timer); sess.onMsg = null;
          cb({ forwarded: false, reason: "pin_rejected", detail: data });
        }
      } else if ((topic.endsWith("/tokenissuance") || topic.endsWith("/gettoken")) && data.accesstoken) {
        clearTimeout(timer); sess.onMsg = null;
        const tok = Object.assign({}, data, { _username: sess.cred.username, _client_id: cid });
        writeJson(TOKENS_FILE, tok);
        try { sess.sock.end(); } catch (_) {}
        pairSession = null;
        if (!done) { done = true; cb({ forwarded: true, paired: true, clientId: cid, days: data.accesstoken_duration_day || "?" }); }
      }
    };
    sess.sock.write(mqttPubPkt("/remoteapp/tv/ui_service/" + cid + "/actions/authenticationcode", JSON.stringify({ authNum: numPin })));
  }
  if (pairSession && pairSession.sock && !pairSession.sock.destroyed) {
    runWithSession(pairSession);
  } else {
    const cred = dynamicCreds("modern");
    openMqttTls(cred, s => {
      const base = "/remoteapp/mobile/" + cred.clientId + "/";
      s.write(mqttSubscribePkt(1, [
        base + "ui_service/data/authenticationcode",
        base + "platform_service/data/tokenissuance",
        base + "platform_service/data/gettoken"
      ]));
      pairSession = { sock: s, cred, onMsg: null };
      setTimeout(() => runWithSession(pairSession), 200);
    }, (t, p) => { if (pairSession && pairSession.onMsg) pairSession.onMsg(t, p); }, err => cb({ forwarded: false, reason: err }));
  }
}
function refreshTokensAndPublish(tok, pubsFn, cb) {
  if (!tok || !tok.refreshtoken) { startPairingSession(cb); return; }
  let done = false;
  openMqttTls({ clientId: tok._client_id, username: tok._username, password: tok.refreshtoken }, s => {
    const base = "/remoteapp/mobile/" + tok._client_id + "/";
    s.write(mqttSubscribePkt(1, [base + "platform_service/data/tokenissuance", base + "platform_service/data/gettoken"]));
    setTimeout(() => s.write(mqttPubPkt("/remoteapp/tv/platform_service/" + tok._client_id + "/data/gettoken", JSON.stringify({ refreshtoken: tok.refreshtoken }))), 150);
  }, (topic, payload) => {
    let data = {};
    try { data = JSON.parse(payload); } catch (_) {}
    if (!done && data.accesstoken) {
      done = true;
      const nt = Object.assign({}, data, { _username: tok._username, _client_id: tok._client_id });
      writeJson(TOKENS_FILE, nt);
      forwardMqttWithTokens(nt, pubsFn, false, cb);
    }
  }, () => { if (!done) { done = true; startPairingSession(cb); } });
  setTimeout(() => { if (!done) { done = true; cb({ forwarded: false, reason: "refresh_timeout" }); } }, 6000);
}
function forwardMqttWithTokens(tok, pubsFn, allowRefresh, cb) {
  const pubs = pubsFn(tok._client_id);
  openMqttTls({ clientId: tok._client_id, username: tok._username, password: tok.accesstoken }, s => {
    for (const [t, m] of pubs) s.write(mqttPubPkt(t, m));
    setTimeout(() => { try { s.end(); } catch (_) {} }, 150);
    cb({ forwarded: true, host: process.env.VIDAA_MQTT_HOST || "127.0.0.1", port: Number(process.env.VIDAA_MQTT_PORT || 36669), topics: pubs.map(x => x[0]) });
  }, null, reason => {
    if (allowRefresh && /connack_refused/.test(reason)) refreshTokensAndPublish(tok, pubsFn, cb);
    else cb({ forwarded: false, reason });
  });
}
function forwardMqttTextInput(text, submit, cb) {
  const tok = readJson(TOKENS_FILE, null);
  const pubsFn = cid => {
    const out = [["/remoteapp/tv/remote_service/" + cid + "/actions/send_text_input", JSON.stringify({ text: String(text), submit: Boolean(submit) })]];
    if (submit) out.push(["/remoteapp/tv/ui_service/" + cid + "/actions/sendkey", "KEY_OK"]);
    return out;
  };
  if (!tok || !tok.accesstoken || !tok._client_id || !tok._username) {
    startPairingSession(cb);
    return;
  }
  forwardMqttWithTokens(tok, pubsFn, true, cb);
}

function readBody(req, cb) {
  let raw = "";
  req.on("data", c => { if (raw.length < 524288) raw += c; });
  req.on("end", () => {
    let parsed = {};
    try { parsed = raw ? JSON.parse(raw) : {}; } catch (_) {}
    cb(parsed);
  });
}

function requestJsonHttps(urlStr, method, headers, body, cb) {
  let u;
  try { u = new URL(urlStr); } catch (_) { cb(0, null); return; }
  const transport = u.protocol === "http:" ? http : https;
  const req = transport.request(u, { method: method || "GET", headers: headers || {} }, r => {
    let b = "";
    r.on("data", c => b += c);
    r.on("end", () => {
      try { cb(r.statusCode || 0, JSON.parse(b)); } catch (_) { cb(r.statusCode || 0, null); }
    });
  });
  req.on("error", () => cb(0, null));
  req.setTimeout(5000, () => req.destroy());
  if (body) req.write(body);
  req.end();
}

function getStremioLastWatched(it) {
  const lw = it && it.state && it.state.lastWatched;
  const parsed = lw ? Date.parse(lw) : 0;
  return parsed || Date.parse((it && it._mtime) || 0) || 0;
}

function isCompletedMovie(it) {
  if (!it || it.type !== "movie" || !it.state) return false;
  if (it.state.flaggedWatched === 1) return true;
  const dur = Number(it.state.duration) || 0;
  const off = Number(it.state.timeOffset) || 0;
  return dur > 0 && (off / dur) >= 0.90;
}

function fetchCloudLibrary(cb) {
  if (!syncState.authKey) { cb([]); return; }
  const payload = JSON.stringify({ authKey: syncState.authKey, collection: "libraryItem", ids: [], all: true });
  requestJsonHttps("https://api.strem.io/api/datastoreGet", "POST", {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store"
  }, payload, (code, data) => {
    const raw = data && Array.isArray(data.result) ? data.result : (Array.isArray(data) ? data : []);
    if (code !== 200 || !raw.length) { cb([]); return; }
    const watched = raw.filter(it => it && it.removed !== true && it.state && it.state.timeOffset > 0 && !isCompletedMovie(it))
      .sort((a, b) => getStremioLastWatched(b) - getStremioLastWatched(a))
      .slice(0, 12)
      .map(it => ({
        itemId: String(it._id || it.id),
        videoId: String((it.state && it.state.video_id) || it._id || it.id),
        source: "stremio",
        launchAppId: "2568",
        streamUrl: "",
        timeOffset: Math.floor((it.state && it.state.timeOffset) || 0),
        duration: Math.floor((it.state && it.state.duration) || 0),
        type: it.type || "movie",
        name: it.name || "Untitled",
        poster: it.poster || "",
        _mtime: getStremioLastWatched(it)
      }));
    cb(watched);
  });
}

function getJellyfinConfig() {
  const cfg = readJson(CONFIG_FILE, {});
  const jf = (cfg && cfg.jellyfin) || {};
  const url = String(process.env.JELLYFIN_URL || jf.url || "").trim().replace(/\/+$/, "");
  const userId = String(process.env.JELLYFIN_USER_ID || jf.userId || "").trim();
  const apiKey = String(process.env.JELLYFIN_API_KEY || jf.apiKey || "").trim();
  return (url && userId && apiKey) ? { url, userId, apiKey } : null;
}

function fetchJellyfinResume(cb) {
  const jf = getJellyfinConfig();
  if (!jf) { cb([]); return; }
  const endpoint = jf.url + "/Users/" + encodeURIComponent(jf.userId) + "/Items/Resume?Recursive=true&Fields=BasicSyncInfo&Limit=15";
  requestJsonHttps(endpoint, "GET", {
    "X-Emby-Token": jf.apiKey,
    "Accept": "application/json",
    "Cache-Control": "no-store"
  }, null, (code, data) => {
    const raw = data && Array.isArray(data.Items) ? data.Items : [];
    if (code !== 200 || !raw.length) { cb([]); return; }
    const items = raw.map(it => {
      if (!it || !it.Id) return null;
      const isEp = it.Type === "Episode";
      const ud = it.UserData || {};
      const timeOffset = Math.floor((Number(ud.PlaybackPositionTicks) || 0) / 10000000);
      const duration = Math.floor((Number(it.RunTimeTicks) || 0) / 10000000);
      const lastPlayed = ud.LastPlayedDate ? (Date.parse(ud.LastPlayedDate) || 0) : 0;
      const posterId = it.SeriesId || it.Id;
      const sub = isEp
        ? ((it.ParentIndexNumber != null ? "S" + it.ParentIndexNumber : "") + (it.IndexNumber != null ? " E" + it.IndexNumber : "") + (it.Name ? " · " + it.Name : "")).trim()
        : (it.ProductionYear ? String(it.ProductionYear) + " · Movie" : "Jellyfin");
      return {
        itemId: String(it.Id),
        videoId: String(it.Id),
        source: "jellyfin",
        launchAppId: "jellyfin-moonfin",
        streamUrl: "",
        timeOffset,
        duration,
        type: isEp ? "series" : "movie",
        name: isEp ? (it.SeriesName || it.Name || "Episode") : (it.Name || "Movie"),
        sub: sub || "Resume",
        poster: jf.url + "/Items/" + encodeURIComponent(posterId) + "/Images/Primary?maxWidth=500&quality=90",
        backdrop: jf.url + "/Items/" + encodeURIComponent(it.Id) + "/Images/Backdrop/0?maxWidth=1280&quality=80",
        tmdbId: (it.ProviderIds && it.ProviderIds.Tmdb) ? it.ProviderIds.Tmdb : null,
        imdb_id: (it.ProviderIds && it.ProviderIds.Imdb) ? it.ProviderIds.Imdb : null,
        _mtime: lastPlayed
      };
    }).filter(Boolean);
    cb(items);
  });
}

const APP_MAP = [
  { re: /netflix/i, appId: "1" },
  { re: /prime|amazon/i, appId: "2" },
  { re: /youtube/i, appId: "3" },
  { re: /hotstar|jiohotstar|disney/i, appId: "328" },
  { re: /hoichoi/i, appId: "2702" },
  { re: /jellyfin/i, appId: "jellyfin" },
  { re: /nuvio/i, appId: "nuviodebug" },
  { re: /stremio/i, appId: "2568" }
];

const TV_HEAD_SEED = `<script id="veil-tv-seed">(function(){var S="http://127.0.0.1:11470";try{if(!localStorage.getItem("streamingServerUrl"))localStorage.setItem("streamingServerUrl",S);var p=localStorage.getItem("profile");if(p){var o=JSON.parse(p);if(o&&o.settings&&o.settings.streamingServerUrl!==S){o.settings.streamingServerUrl=S;localStorage.setItem("profile",JSON.stringify(o));}}var m=(location.search||"").match(/[?&]target=([^&]+)/);var tgt=m?decodeURIComponent(m[1]):"";if(!tgt&&(location.hash||"").indexOf("#/detail/")===0)tgt=location.hash.slice(2);while(tgt&&(tgt.charAt(0)==="#"||tgt.charAt(0)==="/"))tgt=tgt.slice(1);if(tgt){window.__veilTarget=tgt;sessionStorage.setItem("veil_target",tgt);}}catch(_){}})();</script>`;

function buildShim(enableSpatialDpad) {
  return `<style id="veil-tv-shim-css">
::-webkit-scrollbar{width:0!important;height:0!important}
body.veil-theater{font-size:106%;background:#0c0d11!important}
.veil-theater :focus,[data-tv-focus="1"]{outline:3px solid #D9FF6B!important;outline-offset:2px!important}
${enableSpatialDpad ? `:focus{outline:3px solid #D9FF6B!important;outline-offset:3px!important;box-shadow:0 0 18px rgba(217,255,107,.35)!important}` : ""}
</style><script id="veil-tv-shim">(function(){
var SRV="http://127.0.0.1:11470",CTRL="http://127.0.0.1:11471",SPATIAL=${enableSpatialDpad ? "true" : "false"};
if(document.body&&!SPATIAL)document.body.classList.add("veil-theater");
var srvOk=false,tries=0;
function pollSrv(){
  var x=new XMLHttpRequest();x.open("GET",SRV+"/settings",true);
  x.onload=function(){if(x.status===200){srvOk=true;window.dispatchEvent(new CustomEvent("stremio:server-ready"));if(window.__serverUrl&&typeof window.__serverUrl.set==="function")try{window.__serverUrl.set(SRV);}catch(_){}}};
  x.onerror=function(){if(!srvOk&&++tries<40)setTimeout(pollSrv,250);};
  try{x.send();}catch(_){}
}
pollSrv();
function setReactInput(el,val,submit){
  var d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value");
  if(d&&d.set)d.set.call(el,val);else el.value=val;
  el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));
  if(submit){["keydown","keypress","keyup"].forEach(function(t){el.dispatchEvent(new KeyboardEvent(t,{key:"Enter",code:"Enter",keyCode:13,which:13,bubbles:true}));});if(el.form)try{el.form.submit();}catch(_){}}
}
(function connectWs(){
  if(typeof WebSocket!=="function")return;
  try{
    var ws=new WebSocket("ws://127.0.0.1:11471/ws/input");
    ws.onmessage=function(e){try{var m=JSON.parse(e.data||"{}");if(m.type!=="text"||!m.text)return;var el=(document.activeElement&&/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName))?document.activeElement:document.querySelector('input[type="search"],input[placeholder*="Search" i],input');if(el){el.focus();setReactInput(el,m.text,!!m.submit);}else if(m.submit){location.hash="#/search?search="+encodeURIComponent(m.text);}}catch(_){}};
    ws.onclose=function(){setTimeout(connectWs,4000);};
  }catch(_){}
})();
if(SPATIAL){
  function focusables(){return Array.prototype.slice.call(document.querySelectorAll('a,button,input,select,[tabindex]:not([tabindex="-1"]),[role="button"],[class*="meta-item"],[class*="nav-tab"],[class*="episode"],[class*="stream"]')).filter(function(el){var r=el.getBoundingClientRect();return r.width>10&&r.height>10&&getComputedStyle(el).visibility!=="hidden";});}
  function moveFocus(dx,dy){var list=focusables(),cur=document.activeElement;if(!list.length)return;if(!cur||list.indexOf(cur)<0){list[0].focus();return;}var cr=cur.getBoundingClientRect(),cx=cr.left+cr.width/2,cy=cr.top+cr.height/2,best=null,bestScore=1e12;for(var i=0;i<list.length;i++){var el=list[i];if(el===cur)continue;var r=el.getBoundingClientRect(),vx=(r.left+r.width/2)-cx,vy=(r.top+r.height/2)-cy;if((dx&&vx*dx<=8)||(dy&&vy*dy<=8))continue;var dist=Math.hypot(vx,vy)+(dx?Math.abs(vy)*2.5:Math.abs(vx)*2.5);if(dist<bestScore){bestScore=dist;best=el;}}if(best){list.forEach(function(n){n.removeAttribute("data-tv-focus");});best.setAttribute("data-tv-focus","1");best.focus();best.scrollIntoView&&best.scrollIntoView({block:"nearest",inline:"nearest"});}}
  window.addEventListener("keydown",function(e){var kc=e.keyCode,inField=document.activeElement&&/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);if(kc===37||kc===38||kc===39||kc===40){if(inField&&(kc===37||kc===39))return;e.preventDefault();moveFocus(kc===39?1:kc===37?-1:0,kc===40?1:kc===38?-1:0);}else if(kc===13&&document.activeElement&&!inField){document.activeElement.click&&document.activeElement.click();}else if(kc===179||kc===415||kc===19||kc===10252){var v=document.querySelector("video");if(v){e.preventDefault();v.paused?v.play():v.pause();}}else if(kc===8||kc===27||kc===461||kc===10009){if(inField){document.activeElement.blur();e.preventDefault();}else if(location.hash&&location.hash!=="#/"&&location.hash!=="#/board"){history.back();e.preventDefault();}}},true);
}
var targetRoute=window.__veilTarget||"";
if(!targetRoute){try{targetRoute=sessionStorage.getItem("veil_target")||"";}catch(_){}}
if(targetRoute){
  targetRoute=String(targetRoute);
  while(targetRoute&&(targetRoute.charAt(0)==="#"||targetRoute.charAt(0)==="/"))targetRoute=targetRoute.slice(1);
  // Theater boots slowly on the TV and its router resets to the board once
  // core is ready, so keep re-applying the target until it sticks (max 30 s).
  var targetApplied=0,targetStart=Date.now(),stuckSince=0;
  function targetDone(){try{sessionStorage.removeItem("veil_target");}catch(_){}}
  function applyTargetRoute(){
    if(Date.now()-targetStart>30000){targetDone();return;}
    var want="#/"+targetRoute,hh=location.hash||"";
    var ready=!!(window.core&&typeof window.core.getState==="function")||!!document.querySelector("[class*='board'],[class*='nav-bar'],[class*='route-content'],[class*='meta-details']");
    if(hh===want){
      if(!ready)stuckSince=0;
      else if(!stuckSince)stuckSince=Date.now();
      else if(Date.now()-stuckSince>5000){targetDone();return;}
    }else{
      stuckSince=0;
      var isDefault=hh===""||hh==="#"||hh==="#/"||hh.indexOf("#/board")===0||hh.indexOf("#/intro")===0;
      if(!isDefault&&targetApplied>0&&Date.now()-targetStart>4000){targetDone();return;}
      if(ready){targetApplied++;window.location.hash=want;}
    }
    setTimeout(applyTargetRoute,350);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(applyTargetRoute,250);});
  else setTimeout(applyTargetRoute,250);
}
var lastReport=0,seekDone=false,lastSync=0;
function syncCoreState(){
  if(!window.core||typeof window.core.getState!=="function")return;
  var now=Date.now();if(now-lastSync<8000)return;lastSync=now;
  Promise.all([
    window.core.getState("ctx").catch(function(){return null;}),
    window.core.getState("continue_watching_preview").catch(function(){return null;})
  ]).then(function(res){
    var ctx=res[0],cw=res[1];
    var authKey=ctx&&ctx.profile&&ctx.profile.auth&&ctx.profile.auth.key||"";
    var raw=(cw&&cw.libraryItems)||[];
    var items=raw.slice(0,12).map(function(it){return{itemId:it._id||it.id,videoId:(it.state&&it.state.video_id)||it._id,type:it.type||"movie",name:it.name||"Untitled",poster:it.poster||"",timeOffset:(it.state&&it.state.timeOffset)||0,duration:(it.state&&it.state.duration)||0,_mtime:it._mtime?new Date(it._mtime).getTime():Date.now()};});
    if(authKey||items.length){var x=new XMLHttpRequest();x.open("POST",CTRL+"/api/stremio-sync",true);x.setRequestHeader("Content-Type","application/json");x.send(JSON.stringify({authKey:authKey,items:items}));}
  });
}
function reportVideo(v){
  if(!v||!v.currentSrc)return;
  var now=Date.now();if(now-lastReport<4500&&!v.paused)return;lastReport=now;
  var parts=(location.hash||"").split("/"),idx=parts.indexOf("player");
  var itemId=(idx>=0&&parts[idx+4])?decodeURIComponent(parts[idx+4]):((parts[2]==="detail"||parts[2]==="metadetails")&&parts[4]?decodeURIComponent(parts[4]):"stremio");
  var videoId=(idx>=0&&parts[idx+5])?decodeURIComponent(parts[idx+5].split("?")[0]):itemId;
  var type=(idx>=0&&parts[idx+3])?decodeURIComponent(parts[idx+3]):(parts[3]||"movie");
  var payload={itemId:itemId,videoId:videoId,type:type,name:document.title.replace(/ - Stremio.*/,"")||itemId,streamUrl:v.currentSrc,timeOffset:Math.floor(v.currentTime||0),duration:Math.floor(v.duration||0)};
  function post(){var x=new XMLHttpRequest();x.open("POST",CTRL+"/api/playback",true);x.setRequestHeader("Content-Type","application/json");x.send(JSON.stringify(payload));}
  if(window.core&&typeof window.core.getState==="function"){
    window.core.getState("player").then(function(pl){
      var m=pl&&pl.selected&&pl.selected.metaRequest?pl.metaItem&&pl.metaItem.content:null;
      if(m&&m.name)payload.name=m.name;
      if(m&&m.poster)payload.poster=m.poster;
      post();
    }).catch(post);
  }else post();
}
setInterval(function(){
  syncCoreState();
  var v=document.querySelector("video");if(!v)return;
  if(!seekDone){var m=(location.hash||"").match(/[?&]t=(\d+)/);if(m&&v.readyState>=1){seekDone=true;v.currentTime=Number(m[1])||0;}}
  if(!v.paused)reportVideo(v);
},1500);
window.addEventListener("pagehide",function(){var v=document.querySelector("video");if(v){lastReport=0;reportVideo(v);}});
})();</script>`;
}

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  res.setHeader("Content-Type", "application/json");
  if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return; }
  const u = (req.url || "/").split("?")[0];
  if (u === "/start") {
    const started = startServer();
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, started, running: isRunning() }));
  } else if (u === "/stop") {
    stopServer();
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, stopping: true }));
  } else if (u === "/api/config" && req.method === "POST") {
    readBody(req, body => {
      const mode = body.uiMode === "web" ? "web" : "theater";
      const cfg = Object.assign(readJson(CONFIG_FILE, {}), { uiMode: mode });
      writeJson(CONFIG_FILE, cfg);
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, uiMode: mode }));
    });
  } else if (u === "/api/config") {
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, uiMode: getUiMode(), wsClients: wsClients.size, hasAuthKey: Boolean(syncState.authKey) }));
  } else if (u === "/api/stremio-sync" && req.method === "POST") {
    readBody(req, body => {
      if (body.authKey) syncState.authKey = String(body.authKey);
      if (Array.isArray(body.items) && body.items.length) syncState.library = body.items.slice(0, 15);
      writeJson(SYNC_FILE, syncState);
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, synced: syncState.library.length, hasAuthKey: Boolean(syncState.authKey) }));
    });
  } else if (u === "/api/playback" && req.method === "POST") {
    readBody(req, body => {
      const saved = recordPlayback(body);
      res.writeHead(saved ? 200 : 400);
      res.end(JSON.stringify(saved ? { ok: true, item: saved } : { ok: false, error: "missing itemId" }));
    });
  } else if (u === "/api/playback") {
    let pending = 2, cloud = [], jellyfin = [];
    const done = () => {
      if (--pending > 0) return;
      const byId = new Map();
      const absorb = (it, preferStream) => {
        if (!it || !it.itemId) return;
        const src = it.source || "stremio";
        const k = src + ":" + it.itemId;
        const prev = byId.get(k);
        if (!prev) { byId.set(k, Object.assign({ source: src, launchAppId: src === "jellyfin" ? "jellyfin-moonfin" : "2568" }, it)); return; }
        const merged = Object.assign({}, (it._mtime || 0) >= (prev._mtime || 0) ? it : prev);
        if (!merged.streamUrl) merged.streamUrl = (preferStream && it.streamUrl) || prev.streamUrl || it.streamUrl || "";
        if (!merged.poster) merged.poster = prev.poster || it.poster || "";
        if (!merged.backdrop) merged.backdrop = prev.backdrop || it.backdrop || "";
        merged.source = prev.source || merged.source || src;
        merged.launchAppId = prev.launchAppId || merged.launchAppId || (merged.source === "jellyfin" ? "jellyfin-moonfin" : "2568");
        byId.set(k, merged);
      };
      cloud.forEach(it => absorb(it, false));
      jellyfin.forEach(it => absorb(it, false));
      (syncState.library || []).forEach(it => absorb(it, false));
      playbackCache.forEach(it => absorb(it, true));
      const items = Array.from(byId.values()).sort((a, b) => (b._mtime || 0) - (a._mtime || 0)).slice(0, 15);
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, items }));
    };
    fetchCloudLibrary(res1 => { cloud = res1 || []; done(); });
    fetchJellyfinResume(res2 => { jellyfin = res2 || []; done(); });
  } else if (u === "/api/trakt/continue") {
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, enabled: false, items: [] }));
  } else if (u === "/api/mqtt/start-pair") {
    startPairingSession(mqtt => { res.writeHead(200); res.end(JSON.stringify({ ok: true, mqtt })); });
  } else if (u === "/api/mqtt/pair" && req.method === "POST") {
    readBody(req, body => {
      const pin = String(body.pin || "").trim();
      if (!pin) { res.writeHead(400); res.end(JSON.stringify({ ok: false, error: "missing pin" })); return; }
      sendMqttPairPin(pin, body.clientId, mqtt => { res.writeHead(200); res.end(JSON.stringify({ ok: mqtt.forwarded, mqtt })); });
    });
  } else if (u === "/api/app-vis" && req.method === "POST") {
    readBody(req, body => {
      if (body && body.visible) appVisible = { app: String(body.app || "app"), at: Date.now() };
      else if (body && appVisible.app === String(body.app || "app")) appVisible = { app: "", at: 0 };
      res.writeHead(200); res.end("{}");
    });
  } else if (u === "/api/qs-ack") {
    qsAckAt = Date.now();
    res.writeHead(200); res.end("{}");
  } else if (u.indexOf("/api/jf-find") === 0) {
    const q = new URL(req.url, "http://x").searchParams;
    const imdb = String(q.get("imdb") || ""), jf = getJellyfinConfig();
    if (!jf || !/^tt\d+$/.test(imdb)) { res.writeHead(200); res.end(JSON.stringify({ ok: false })); return; }
    const endpoint = jf.url + "/Users/" + encodeURIComponent(jf.userId) + "/Items?Recursive=true&Limit=1&IncludeItemTypes=Movie,Series&AnyProviderIdEquals=" + encodeURIComponent("imdb." + imdb);
    requestJsonHttps(endpoint, "GET", { "X-Emby-Token": jf.apiKey, "Accept": "application/json" }, null, (code, data) => {
      const it = data && Array.isArray(data.Items) && data.Items[0];
      res.writeHead(200);
      res.end(JSON.stringify(it ? { ok: true, id: it.Id, type: it.Type } : { ok: false }));
    });
  } else if (u === "/api/app-cw" && req.method === "POST") {
    readBody(req, body => {
      const app = String((body && body.app) || "");
      if (!/^(nuvio|aiostreams)$/.test(app) || !Array.isArray(body.items)) { res.writeHead(400); res.end("{}"); return; }
      const items = body.items.slice(0, 20);
      fillNames(items, () => {
        writeJson(path.join(APPDATA, "cw-" + app + ".json"), { at: Date.now(), items });
        res.writeHead(200); res.end(JSON.stringify({ ok: true, n: items.length }));
      });
    });
  } else if (u === "/api/app-cw") {
    const out = {};
    ["nuvio", "aiostreams"].forEach(a => { out[a] = (readJson(path.join(APPDATA, "cw-" + a + ".json"), {}).items) || []; });
    res.writeHead(200); res.end(JSON.stringify(out));
  } else if (u === "/api/remote-info") {
    const url = remoteUrl(remoteToken());
    res.writeHead(200);
    res.end(JSON.stringify({ ok: !!url, url }));
  } else if (u === "/api/remote-qr.png") {
    const url = remoteUrl(remoteToken());
    const m = url && qrMatrix(url);
    if (!m) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "no-store" });
    res.end(pngFromMatrix(m, 6, 3));
  } else if (u === "/api/input/text" && req.method === "POST") {
    readBody(req, body => {
      const text = typeof body.text === "string" ? body.text.trim() : "";
      const submit = body.submit !== false;
      if (!text) { res.writeHead(400); res.end(JSON.stringify({ ok: false, error: "missing text" })); return; }
      const wsSent = wsBroadcast({ type: "text", text, submit, ts: Date.now() });
      if (wsSent > 0) {
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, text, submit, wsClients: wsSent, mqtt: { forwarded: false, reason: "ws_active" } }));
        return;
      }
      forwardMqttTextInput(text, submit, mqtt => {
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, text, submit, wsClients: 0, mqtt }));
      });
    });
  } else {
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, running: isRunning(), pid: srv ? srv.pid : null, uiMode: getUiMode() }));
  }
});

server.on("upgrade", (req, socket) => {
  if ((req.url || "").split("?")[0] !== "/ws/input") { socket.destroy(); return; }
  const key = req.headers["sec-websocket-key"];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash("sha1").update(key + WS_GUID).digest("base64");
  socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + accept + "\r\n\r\n");
  wsClients.add(socket);
  socket.on("data", buf => {
    if (buf.length >= 2) {
      const op = buf[0] & 0x0f;
      if (op === 0x8) { wsClients.delete(socket); try { socket.end(); } catch (_) {} }
      else if (op === 0x9) { try { socket.write(Buffer.from([0x8a, 0x00])); } catch (_) {} }
    }
  });
  socket.on("close", () => wsClients.delete(socket));
  socket.on("error", () => wsClients.delete(socket));
});

// Lightweight Stremio Theater / Web v5 reverse proxy (127.0.0.1:11472)
const proxyServer = http.createServer((req, res) => {
  const rawUrl = req.url || "/";
  const qIdx = rawUrl.indexOf("?");
  let pathname = qIdx >= 0 ? rawUrl.slice(0, qIdx) : rawUrl;
  const search = qIdx >= 0 ? rawUrl.slice(qIdx) : "";
  const modeMatch = search.match(/[?&]mode=(web|theater)/);
  const mode = modeMatch ? modeMatch[1] : getUiMode();
  if (pathname === "/" || pathname === "/index.html") startServer();
  if (pathname === "/__veil-input.js") { serveInputJs(res); return; }

  const upstreamHost = mode === "web" ? "web.stremio.com" : "noobygains.github.io";
  const upstreamPath = mode === "web"
    ? pathname
    : (pathname.startsWith("/stremio-vidaa-tv") ? pathname : "/stremio-vidaa-tv" + (pathname === "/" ? "/" : pathname));

  const isHtmlReq = pathname === "/" || pathname.endsWith(".html");
  const hdrs = Object.assign({}, req.headers, { host: upstreamHost });
  if (isHtmlReq) hdrs["accept-encoding"] = "identity";
  delete hdrs["origin"]; delete hdrs["referer"];

  const upReq = https.request({ hostname: upstreamHost, port: 443, path: upstreamPath + search, method: req.method, headers: hdrs }, upRes => {
    const respHeaders = Object.assign({}, upRes.headers);
    delete respHeaders["content-security-policy"];
    delete respHeaders["content-security-policy-report-only"];
    delete respHeaders["x-frame-options"];
    delete respHeaders["content-length"];
    respHeaders["access-control-allow-origin"] = "*";

    const ctype = String(respHeaders["content-type"] || "");
    if (ctype.includes("text/html") && upRes.statusCode === 200) {
      let html = "";
      upRes.setEncoding("utf8");
      upRes.on("data", c => html += c);
      upRes.on("end", () => {
        const shim = buildShim(mode === "web");
        let injected = html.includes("</head>") ? html.replace("</head>", TV_HEAD_SEED + "</head>") : (TV_HEAD_SEED + html);
        injected = withInputTag(injected);
        injected = injected.includes("</body>")
          ? injected.replace("</body>", shim + "</body>")
          : (injected + shim);
        res.writeHead(200, respHeaders);
        res.end(injected);
      });
    } else {
      if (upRes.statusCode === 200 && /[.-][0-9a-f]{8,}\.(js|css|wasm|woff2?|ttf|png|svg|webp)$/i.test(pathname)) {
        respHeaders["cache-control"] = "public, max-age=31536000, immutable";
        delete respHeaders["expires"]; delete respHeaders["pragma"];
      }
      res.writeHead(upRes.statusCode || 200, respHeaders);
      upRes.pipe(res);
    }
  });
  upReq.on("error", err => {
    res.writeHead(502, { "Content-Type": "text/plain" });
    res.end("Proxy upstream error: " + err.message);
  });
  req.pipe(upReq);
});

// ---- Laptop / phone remote --------------------------------------------------
// remote/remote.html is served on the LAN at :11480 behind a random key; it
// types into and steers the web apps this daemon serves, through /ws/input
// (rtext / rkey messages, handled by remote/input.js inside each app page).
const REMOTE_DIR = path.join(DIR, "remote");
const REMOTE_PORT = 11480;
const REMOTE_KEYS = ["UP", "DOWN", "LEFT", "RIGHT", "OK", "BACK", "PLAYPAUSE", "DEL", "HOME", "VOLUP", "VOLDOWN", "MUTE", "MENU", "EXIT", "SETTINGS"];
// Linux key codes the TV's own remote produces (/config/mufirkeymap). Writing
// them to the IR receiver's event node acts like the real remote, in every app.
const IR_NODE = "/dev/input/event1";
const IR_CODES = { UP: 0x67, DOWN: 0x6c, LEFT: 0x69, RIGHT: 0x6a, OK: 0x160, BACK: 0x9e, HOME: 0x66,
  PLAYPAUSE: 0xa4, VOLUP: 0x73, VOLDOWN: 0x72, MUTE: 0x71, MENU: 0x8b, EXIT: 0xae, SETTINGS: 0x2b7 };
let irFd = null;
function irEvent(type, code, value) {
  const b = Buffer.alloc(16);
  const now = Date.now();
  b.writeUInt32LE(Math.floor(now / 1000), 0);
  b.writeUInt32LE((now % 1000) * 1000, 4);
  b.writeUInt16LE(type, 8); b.writeUInt16LE(code, 10); b.writeInt32LE(value, 12);
  return b;
}
function injectKey(name) {
  const code = IR_CODES[name];
  if (!code) return false;
  try {
    if (irFd === null) irFd = fs.openSync(IR_NODE, "w");
    fs.writeSync(irFd, Buffer.concat([irEvent(1, code, 1), irEvent(0, 0, 0)]));
    setTimeout(() => { try { fs.writeSync(irFd, Buffer.concat([irEvent(1, code, 0), irEvent(0, 0, 0)])); } catch (_) {} }, 60);
    return true;
  } catch (e) {
    console.log("key inject failed: " + e.message);
    try { if (irFd !== null) fs.closeSync(irFd); } catch (_) {}
    irFd = null;
    return false;
  }
}
// Text for apps we do not serve (YouTube, Netflix, system screens): type it as
// keyboard keys on the Bluetooth remote's node, which the TV maps like a keyboard.
const KBD_NODE = "/dev/input/event3";
const KBD = { a: 30, b: 48, c: 46, d: 32, e: 18, f: 33, g: 34, h: 35, i: 23, j: 36, k: 37, l: 38, m: 50, n: 49, o: 24, p: 25,
  q: 16, r: 19, s: 31, t: 20, u: 22, v: 47, w: 17, x: 45, y: 21, z: 44, "1": 2, "2": 3, "3": 4, "4": 5, "5": 6, "6": 7, "7": 8,
  "8": 9, "9": 10, "0": 11, " ": 57, "-": 12, "=": 13, "[": 26, "]": 27, ";": 39, "'": 40, ",": 51, ".": 52, "/": 53, "\\": 43, "`": 41 };
const KBD_SHIFT = { "!": "1", "@": "2", "#": "3", "$": "4", "%": "5", "^": "6", "&": "7", "*": "8", "(": "9", ")": "0", "_": "-", "+": "=",
  "{": "[", "}": "]", ":": ";", "\"": "'", "<": ",", ">": ".", "?": "/", "|": "\\", "~": "`" };
let kbdFd = null, kbdQueue = [], kbdBusy = false, typedText = "";
function kbdWrite(code, value) {
  if (kbdFd === null) kbdFd = fs.openSync(KBD_NODE, "w");
  fs.writeSync(kbdFd, Buffer.concat([irEvent(4, 4, code), irEvent(1, code, value), irEvent(0, 0, 0)]));
}
function kbdPump() {
  if (kbdBusy) return;
  const step = kbdQueue.shift();
  if (!step) return;
  kbdBusy = true;
  try {
    if (step.shift) kbdWrite(42, 1);
    kbdWrite(step.code, 1);
    setTimeout(() => {
      try { kbdWrite(step.code, 0); if (step.shift) kbdWrite(42, 0); } catch (_) {}
      setTimeout(() => { kbdBusy = false; kbdPump(); }, 35);
    }, 30);
  } catch (e) {
    console.log("keyboard inject failed: " + e.message);
    try { if (kbdFd !== null) fs.closeSync(kbdFd); } catch (_) {}
    kbdFd = null; kbdQueue = []; kbdBusy = false;
  }
}
function kbdChar(ch) {
  const lower = ch.toLowerCase();
  if (KBD[ch] != null) return { code: KBD[ch], shift: false };
  if (KBD[lower] != null && lower !== ch) return { code: KBD[lower], shift: true };
  if (KBD_SHIFT[ch]) return { code: KBD[KBD_SHIFT[ch]], shift: true };
  return null;
}
// Brings what is typed on the TV in line with the phone's text box: erase back
// to the shared start, then type the rest.
function kbdSync(text, submit) {
  let p = 0;
  while (p < typedText.length && p < text.length && typedText[p] === text[p]) p++;
  for (let i = typedText.length; i > p; i--) kbdQueue.push({ code: 14, shift: false });
  for (const ch of text.slice(p)) { const k = kbdChar(ch); if (k) kbdQueue.push(k); }
  typedText = text;
  if (submit) { kbdQueue.push({ code: 28, shift: false }); typedText = ""; }
  kbdPump();
}
// Web apps we serve report when they are on screen; text goes to them directly.
let appVisible = { app: "", at: 0 };
function webAppOnScreen() { return appVisible.app && Date.now() - appVisible.at < 15000; }
// Quick settings: the home screen opens it (it can reach the settings app's quick
// page); when the home does not answer, press the TV's own Settings key.
let qsAckAt = 0;

// The TV's firewall admits no new IPv4 ports, but IPv6 reaches it, so phones use
// the TV's global IPv6 address. Only this network (same /64, link-local, or the
// SSH tunnel on loopback) may use the remote.
function tvIpv6() {
  try {
    const rows = fs.readFileSync("/proc/net/if_inet6", "utf8").trim().split("\n").map(l => l.trim().split(/\s+/));
    const g = rows.filter(r => r[5] && /^(wlan|eth)/.test(r[5]) && r[3] === "00" && !/^f[cd]/.test(r[0]))[0];
    if (!g) return null;
    return g[0].match(/.{4}/g).map(x => x.replace(/^0+(?=.)/, "")).join(":");
  } catch (_) { return null; }
}
function v6prefix(a) {
  const parts = String(a || "").toLowerCase().split("::")[0].split(":");
  return parts.slice(0, 4).map(x => x.replace(/^0+(?=.)/, "")).join(":");
}
function remoteAllowed(addr) {
  addr = String(addr || "").replace(/^::ffff:/, "");
  if (addr === "127.0.0.1" || addr === "::1") return true;
  if (/^fe80:/i.test(addr)) return true;
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(addr)) return true;
  const mine = tvIpv6();
  return !!mine && v6prefix(addr) === v6prefix(mine);
}
function remoteUrl(token) {
  const v6 = tvIpv6();
  return v6 ? "http://[" + v6 + "]:" + REMOTE_PORT + "/?k=" + token.slice(0, 16) : null;
}
// QR codes come from qrcode-generator (MIT, shipped with Nuvio), kept in remote/.
let qrLib = null;
function qrMatrix(text) {
  try {
    if (!qrLib) {
      const vm = require("vm"), ctx = {};
      vm.createContext(ctx);
      vm.runInContext(fs.readFileSync(path.join(REMOTE_DIR, "qrcode-generator.js"), "utf8"), ctx);
      qrLib = ctx.qrcode;
    }
    const q = qrLib(0, "M"); q.addData(text); q.make();
    const n = q.getModuleCount(), m = [];
    for (let r = 0; r < n; r++) { const row = []; for (let c = 0; c < n; c++) row.push(q.isDark(r, c)); m.push(row); }
    return m;
  } catch (e) { console.log("qr: " + e.message); return null; }
}
// Nuvio keeps only ids with its progress; look names and art up once on Cinemeta.
const nameCache = {};
function fillNames(items, cb) {
  const need = items.filter(it => it && !it.name && /^tt\d+$/.test(it.imdbId || ""));
  if (!need.length) { cb(); return; }
  let left = need.length;
  need.forEach(it => {
    const key = it.type + "/" + it.imdbId;
    const finish = m => { if (m) { it.name = m.name || ""; it.poster = it.poster || m.poster || ""; it.backdrop = it.backdrop || m.background || ""; } if (--left === 0) cb(); };
    if (nameCache[key]) { finish(nameCache[key]); return; }
    const req2 = https.get("https://v3-cinemeta.strem.io/meta/" + key + ".json", r => {
      let b = ""; r.on("data", d => b += d);
      r.on("end", () => { let m = null; try { m = JSON.parse(b).meta || null; } catch (_) {} if (m) nameCache[key] = { name: m.name, poster: m.poster, background: m.background }; finish(nameCache[key]); });
    });
    req2.on("error", () => finish(null));
    req2.setTimeout(8000, () => req2.destroy());
  });
}
function pngFromMatrix(m, scale, border) {
  const zlib = require("zlib");
  const n = m.length, size = (n + border * 2) * scale;
  const raw = Buffer.alloc((size + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const mx = Math.floor(x / scale) - border, my = Math.floor(y / scale) - border;
      const dark = mx >= 0 && my >= 0 && mx < n && my < n && m[my][mx];
      raw[y * (size + 1) + 1 + x] = dark ? 0 : 255;
    }
  }
  const crcTable = []; for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[i] = c >>> 0; }
  const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 0; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const INPUT_TAG = '<script src="/__veil-input.js"></script>';
function remoteToken() {
  const f = path.join(APPDATA, "remote-token");
  let t = "";
  try { t = fs.readFileSync(f, "utf8").trim(); } catch (_) {}
  if (!/^[a-f0-9]{24,}$/.test(t)) {
    t = crypto.randomBytes(16).toString("hex");
    try { fs.mkdirSync(APPDATA, { recursive: true }); fs.writeFileSync(f, t, { mode: 0o600 }); } catch (_) {}
  }
  return t;
}
function serveInputJs(res) {
  fs.readFile(path.join(REMOTE_DIR, "input.js"), (err, data) => {
    res.writeHead(err ? 404 : 200, { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-store" });
    res.end(err ? "" : data);
  });
}
function withInputTag(html) {
  if (html.indexOf("/__veil-input.js") >= 0) return html;
  return html.includes("</head>") ? html.replace("</head>", INPUT_TAG + "</head>") : INPUT_TAG + html;
}
function startRemoteServer() {
  const token = remoteToken();
  const srv = http.createServer((req, res) => {
    let url;
    try { url = new URL(req.url || "/", "http://x"); } catch (_) { res.writeHead(400); res.end(); return; }
    const given = url.searchParams.get("k") || "";
    const want = given.length === 16 ? token.slice(0, 16) : token;
    const ok = remoteAllowed(req.socket.remoteAddress) && given.length === want.length &&
      crypto.timingSafeEqual(Buffer.from(given), Buffer.from(want));
    if (!ok) { res.writeHead(403, { "Content-Type": "text/plain" }); res.end("Forbidden"); return; }
    const json = (obj) => { res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); };
    if (url.pathname === "/" && req.method === "GET") {
      fs.readFile(path.join(REMOTE_DIR, "remote.html"), "utf8", (err, data) => {
        res.writeHead(err ? 500 : 200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(err ? "remote page missing" : data.split("__K__").join(encodeURIComponent(given)));
      });
    } else if (url.pathname === "/manifest.webmanifest") {
      const k = encodeURIComponent(given);
      res.writeHead(200, { "Content-Type": "application/manifest+json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({
        name: "TV Remote", short_name: "TV Remote", start_url: "/?k=" + k, scope: "/", display: "standalone",
        background_color: "#0b0d12", theme_color: "#0b0d12", orientation: "portrait",
        icons: [{ src: "/icon-192.png?k=" + k, sizes: "192x192", type: "image/png" }, { src: "/icon-512.png?k=" + k, sizes: "512x512", type: "image/png" }]
      }));
    } else if (/^\/(icon-192|icon-512|apple-touch-icon)\.png$/.test(url.pathname)) {
      fs.readFile(path.join(REMOTE_DIR, url.pathname.slice(1)), (err, data) => {
        res.writeHead(err ? 404 : 200, { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" });
        res.end(err ? "" : data);
      });
    } else if (url.pathname === "/api/status") {
      json({ ok: true, clients: wsClients.size, app: webAppOnScreen() ? appVisible.app : "" });
    } else if (url.pathname === "/api/text" && req.method === "POST") {
      readBody(req, body => {
        const text = typeof body.text === "string" ? body.text.slice(0, 500) : "";
        if (body.reset === true) { typedText = ""; json({ ok: true }); return; }
        if (webAppOnScreen()) {
          json({ ok: true, to: appVisible.app, clients: wsBroadcast({ type: "rtext", text, submit: body.submit === true, ts: Date.now() }) });
          return;
        }
        try { kbdSync(text, body.submit === true); json({ ok: true, to: "keyboard" }); }
        catch (e) { json({ ok: false, error: e.message }); }
      });
    } else if (url.pathname === "/api/key" && req.method === "POST") {
      readBody(req, body => {
        const key = String(body.key || "");
        if (REMOTE_KEYS.indexOf(key) < 0) { res.writeHead(400); res.end(JSON.stringify({ ok: false })); return; }
        if (injectKey(key)) { json({ ok: true, clients: wsClients.size, system: true }); return; }
        json({ ok: true, clients: wsBroadcast({ type: "rkey", key, ts: Date.now() }) });
      });
    } else {
      res.writeHead(404); res.end();
    }
  });
  srv.on("error", e => console.log("remote server: " + e.message));
  srv.listen(REMOTE_PORT, "::");
  return srv;
}

// Moonfin local HTTP server (127.0.0.1:8099) for native VIDAA browser launch
const MOONFIN_DIR = "/var/local/alvidaa/moonfin";
const MOONFIN_MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".ico": "image/x-icon",
  ".map": "application/json",
  ".txt": "text/plain",
  ".wasm": "application/wasm",
  ".xml": "application/xml"
};

function startMoonfinServer(rootDir, port) {
  rootDir = rootDir || MOONFIN_DIR;
  port = port || 8099;
  const indexHtml = path.join(rootDir, "index.html");
  if (!fs.existsSync(indexHtml)) return null;
  let buildId = String(Math.floor(fs.statSync(indexHtml).mtimeMs));
  const mfServer = http.createServer((req, res) => {
    const rawUrl = req.url || "/";
    const qIdx = rawUrl.indexOf("?");
    const pathname = qIdx >= 0 ? rawUrl.slice(0, qIdx) : rawUrl;
    const search = qIdx >= 0 ? rawUrl.slice(qIdx) : "";
    try { buildId = String(Math.floor(fs.statSync(indexHtml).mtimeMs)); } catch (_) {}
    if (pathname === "/" || pathname === "/index.html") {
      res.writeHead(302, {
        "Location": "/b/" + buildId + "/" + search,
        "Cache-Control": "no-store"
      });
      res.end();
      return;
    }
    let relPath = pathname;
    const bPrefix = pathname.match(/^\/b\/[^/]+(\/.*)?$/);
    const immutable = Boolean(bPrefix);
    if (bPrefix) relPath = bPrefix[1] || "/";
    if (relPath === "/" || relPath === "") relPath = "/index.html";
    if (relPath === "/__veil-input.js") { serveInputJs(res); return; }
    let decoded;
    try { decoded = decodeURIComponent(relPath); } catch (_) { decoded = relPath; }
    let filePath = path.resolve(rootDir, "." + decoded);
    if (!filePath.startsWith(path.resolve(rootDir))) {
      res.writeHead(403, { "Content-Type": "text/plain" });
      res.end("Forbidden");
      return;
    }
    if (!fs.existsSync(filePath) && path.extname(filePath)) {
      const m = decoded.match(/\/(assets|static|css|chunks|res|js|fonts?)\/.*$/);
      if (m) {
        const alt = path.resolve(rootDir, "." + m[0]);
        if (alt.startsWith(path.resolve(rootDir)) && fs.existsSync(alt)) filePath = alt;
      }
    }
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      const hasExt = Boolean(path.extname(filePath));
      if (!hasExt && fs.existsSync(indexHtml)) {
        filePath = indexHtml;
      } else {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not found");
        return;
      }
    }
    const ext = path.extname(filePath).toLowerCase();
    const isHtml = ext === ".html";
    if (isHtml && path.basename(filePath) === "index.html") {
      fs.readFile(filePath, "utf8", (err, html) => {
        if (err) { res.writeHead(500); res.end(); return; }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(withInputTag(html));
      });
      return;
    }
    res.writeHead(200, {
      "Content-Type": MOONFIN_MIME[ext] || "application/octet-stream",
      "Cache-Control": (immutable && !isHtml) ? "public, max-age=31536000, immutable" : "no-store"
    });
    fs.createReadStream(filePath).pipe(res);
  });
  mfServer.on("error", e => console.log("static server " + port + ": " + e.message));
  mfServer.listen(port, "127.0.0.1");
  return mfServer;
}

if (process.argv[2] === "--pair" && process.argv[3]) {
  sendMqttPairPin(process.argv[3], process.argv[4], r => { console.log(JSON.stringify(r)); process.exit(r.forwarded ? 0 : 1); });
} else {
  server.listen(11471, "127.0.0.1");
  proxyServer.listen(11472, "127.0.0.1");
  startMoonfinServer();
  // Nuvio (NuvioWeb Smart TV build) served the same way on 8098.
  startMoonfinServer("/var/local/alvidaa/nuvio", 8098);
  // AIOStreams TV app (official webOS build + VIDAA shim) on 8097.
  startMoonfinServer("/var/local/alvidaa/aiostreams", 8097);
  startRemoteServer();
}
