// MUTU∩L Bridge — service worker (Manifest V3)
//
// Alur: web app (externally_connectable) membuka PORT ke sini.
//   PING            -> cek terpasang + login Instagram
//   FETCH_USER_DATA -> tarik following/followers di dalam tab instagram.com
//   CANCEL          -> batalkan job berjalan
// Data ditarik DI DALAM tab instagram.com (same-origin, cookie ikut otomatis),
// bukan dari service worker ini, supaya sesi login terpakai dan tidak kena CORS.

importScripts("config.js");
const CFG = self.MUTUAL_CONFIG;

// requestId -> { port, cancelled } untuk merutekan progres & pembatalan
const jobs = new Map();
// state tab IG per port: { tabId, owned } (owned = kita yang buka, tutup saat selesai)
const tabState = new WeakMap();

// ---------- util ----------
async function getCookie(name) {
  try {
    const c = await chrome.cookies.get({ url: CFG.IG_ORIGIN, name });
    return c && c.value ? c.value : null;
  } catch {
    return null;
  }
}

async function isLoggedIn() {
  const [sid, uid] = await Promise.all([getCookie("sessionid"), getCookie("ds_user_id")]);
  return Boolean(sid && uid);
}

// cari tab instagram.com yang sudah terbuka, atau buka baru (active:false)
async function ensureIgTab(port) {
  let st = tabState.get(port);
  if (st && st.tabId != null) {
    try {
      const tab = await chrome.tabs.get(st.tabId);
      if (tab && tab.url && tab.url.startsWith(CFG.IG_ORIGIN)) return st.tabId;
    } catch {
      /* tab hilang, buka ulang */
    }
  }

  const existing = await chrome.tabs.query({ url: "https://www.instagram.com/*" });
  if (existing.length) {
    st = { tabId: existing[0].id, owned: false };
    tabState.set(port, st);
    return st.tabId;
  }

  const tab = await chrome.tabs.create({ url: CFG.IG_ORIGIN + "/", active: false });
  await waitForTabComplete(tab.id);
  st = { tabId: tab.id, owned: true };
  tabState.set(port, st);
  return tab.id;
}

function waitForTabComplete(tabId) {
  return new Promise((resolve) => {
    const done = () => {
      chrome.tabs.get(tabId).then((t) => {
        if (t && t.status === "complete") {
          chrome.tabs.onUpdated.removeListener(listener);
          resolve();
        }
      }).catch(() => resolve());
    };
    const listener = (id, info) => { if (id === tabId && info.status === "complete") done(); };
    chrome.tabs.onUpdated.addListener(listener);
    // jaga-jaga kalau sudah complete sebelum listener terpasang
    done();
    setTimeout(() => { chrome.tabs.onUpdated.removeListener(listener); resolve(); }, 15000);
  });
}

// tutup tab IG hanya jika kita yang membukanya
async function closeOwnedTab(port) {
  const st = tabState.get(port);
  if (st && st.owned && st.tabId != null) {
    try { await chrome.tabs.remove(st.tabId); } catch {}
  }
  tabState.delete(port);
}

// ---------- progres dari agent (berjalan di tab IG) ----------
chrome.runtime.onMessage.addListener((msg) => {
  if (!msg || msg.__mutual !== true || msg.kind !== "progress") return;
  const job = jobs.get(msg.requestId);
  if (!job || job.cancelled) return;
  try {
    job.port.postMessage({
      type: "PROGRESS",
      requestId: msg.requestId,
      username: msg.username,
      dataType: msg.dataType,
      fetched: msg.fetched,
      page: msg.page,
    });
  } catch {}
});

// ---------- koneksi dari web app ----------
chrome.runtime.onConnectExternal.addListener((port) => {
  port.onMessage.addListener((msg) => handleMessage(port, msg));
  port.onDisconnect.addListener(() => {
    // tandai semua job port ini batal, lalu tutup tab yang kita buka
    for (const [rid, job] of jobs) if (job.port === port) { job.cancelled = true; jobs.delete(rid); }
    closeOwnedTab(port);
  });
});

async function handleMessage(port, msg) {
  if (!msg || typeof msg.type !== "string") return;
  const requestId = msg.requestId;

  if (msg.type === "PING") {
    port.postMessage({ type: "PONG", requestId, installed: true, loggedIn: await isLoggedIn() });
    return;
  }

  if (msg.type === "CANCEL") {
    const job = jobs.get(requestId);
    if (job) { job.cancelled = true; jobs.delete(requestId); }
    return;
  }

  if (msg.type === "FETCH_USER_DATA") {
    await runFetch(port, msg);
    return;
  }
}

async function runFetch(port, msg) {
  const requestId = msg.requestId;
  const username = normalizeUsername(msg.username);
  const dataType = ["following", "followers", "both"].includes(msg.dataType) ? msg.dataType : "both";
  const maxAmount = clampAmount(msg.maxAmount);

  if (!username) {
    port.postMessage({ type: "ERROR", requestId, username: msg.username, error: "INVALID_USERNAME" });
    return;
  }
  if (!(await isLoggedIn())) {
    port.postMessage({ type: "ERROR", requestId, username, error: "NOT_LOGGED_IN" });
    return;
  }

  jobs.set(requestId, { port, cancelled: false });
  let tabId;
  try {
    tabId = await ensureIgTab(port);
  } catch (e) {
    jobs.delete(requestId);
    port.postMessage({ type: "ERROR", requestId, username, error: "NO_TAB", message: String(e) });
    return;
  }

  try {
    const [inj] = await chrome.scripting.executeScript({
      target: { tabId },
      world: "ISOLATED", // cookie same-origin ikut; chrome.runtime tersedia
      func: igAgent,
      args: [{
        username, dataType, maxAmount, requestId,
        appId: CFG.IG_APP_ID, origin: CFG.IG_ORIGIN, pageSize: CFG.PAGE_SIZE,
        delayMin: CFG.DELAY_MIN_MS, delayMax: CFG.DELAY_MAX_MS,
      }],
    });
    const job = jobs.get(requestId);
    if (job && job.cancelled) { jobs.delete(requestId); return; }
    const res = inj && inj.result;
    if (!res) {
      port.postMessage({ type: "ERROR", requestId, username, error: "UNKNOWN", message: "agent kosong" });
    } else if (res.error) {
      port.postMessage({ type: "ERROR", requestId, username, error: res.error, message: res.message || "" });
    } else {
      port.postMessage({ type: "RESULT", requestId, username, ...res });
    }
  } catch (e) {
    port.postMessage({ type: "ERROR", requestId, username, error: "INJECTION_FAILED", message: String(e) });
  } finally {
    jobs.delete(requestId);
  }
}

function normalizeUsername(raw) {
  let s = String(raw || "").trim();
  const m = s.match(/instagram\.com\/([^/?#\s]+)/i);
  if (m) s = m[1];
  s = s.replace(/^@+/, "").replace(/\s+/g, "").replace(/[/?#].*$/, "").toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(s) ? s : "";
}

function clampAmount(n) {
  n = parseInt(n, 10);
  if (!Number.isFinite(n) || n <= 0) n = 1500;
  return Math.min(n, CFG.HARD_MAX_AMOUNT);
}

// =====================================================================
// Agent: DISUNTIKKAN ke tab instagram.com. Harus mandiri (tanpa closure
// ke variabel luar). Semua yang dibutuhkan lewat argumen `a`.
// =====================================================================
async function igAgent(a) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const jitter = () => a.delayMin + Math.random() * (a.delayMax - a.delayMin);
  const getCsrf = () => (document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/) || [])[1] || "";

  function headers() {
    return {
      "x-ig-app-id": a.appId,
      "x-csrftoken": getCsrf(),
      "x-requested-with": "XMLHttpRequest",
    };
  }

  async function igGet(url) {
    const res = await fetch(url, { headers: headers(), credentials: "include" });
    if (res.status === 401 || res.status === 403) {
      const err = new Error("auth"); err.code = "NOT_LOGGED_IN"; throw err;
    }
    if (res.status === 404) { const e = new Error("nf"); e.code = "NOT_FOUND"; throw e; }
    if (res.status === 429) { const e = new Error("rl"); e.code = "RATE_LIMITED"; throw e; }
    if (!res.ok) { const e = new Error("http " + res.status); e.code = "UNKNOWN"; throw e; }
    const json = await res.json();
    if (json && (json.message === "checkpoint_required" || json.checkpoint_url)) {
      const e = new Error("cp"); e.code = "CHECKPOINT"; throw e;
    }
    return json;
  }

  function mapUser(u) {
    return {
      pk: String(u.pk || u.id || ""),
      username: u.username,
      full_name: u.full_name || "",
      profile_pic_url: u.profile_pic_url || "",
      is_verified: Boolean(u.is_verified),
      follower_count: null, // endpoint list tidak menyediakannya
    };
  }

  // Cadangan: cari lewat search, lalu cek status follow lewat friendships/show
  async function findHit() {
    const q = encodeURIComponent(a.username);
    const tries = [
      async () => {
        const j = await igGet(a.origin + "/api/v1/web/search/topsearch/?context=blended&include_reel=false&query=" + q);
        return ((j && j.users) || []).map((x) => x.user);
      },
      async () => {
        const j = await igGet(a.origin + "/web/search/topsearch/?context=blended&include_reel=false&query=" + q);
        return ((j && j.users) || []).map((x) => x.user);
      },
      async () => {
        const j = await igGet(a.origin + "/api/v1/users/search/?q=" + q);
        return (j && j.users) || [];
      },
      // terakhir: baca halaman profil (HTML) dan ambil id-nya
      async () => {
        const res = await fetch(a.origin + "/" + encodeURIComponent(a.username) + "/", { credentials: "include" });
        if (!res.ok) return [];
        const html = await res.text();
        // hanya pola yang pasti milik profil ini (bukan "user_id" = akun yang login)
        const esc = a.username.replace(/\./g, "\\.");
        const m = html.match(/"profilePage_(\d+)"/) || html.match(/"profile_id":"(\d+)"/)
          || html.match(new RegExp('"(?:id|pk)":"(\\d+)"[^{}]{0,300}?"username":"' + esc + '"'))
          || html.match(new RegExp('"username":"' + esc + '"[^{}]{0,300}?"(?:id|pk)":"(\\d+)"'));
        if (!m) return [];
        // is_private di HTML bisa milik akun lain di halaman: tandai "tidak diketahui"
        return [{ username: a.username, pk: m[1], is_private: null, fromHtml: true }];
      },
    ];
    let lastErr = null;
    for (const t of tries) {
      try {
        const hit = (await t()).find((u) => u && String(u.username).toLowerCase() === a.username);
        if (hit && hit.pk) return hit;
      } catch (e) {
        lastErr = e;
        if (e.code === "RATE_LIMITED" || e.code === "CHECKPOINT") throw e;
      }
    }
    if (lastErr && lastErr.code === "NOT_LOGGED_IN") throw lastErr;
    return null;
  }

  async function profileViaSearch() {
    const hit = await findHit();
    if (!hit) { const e = new Error("nf"); e.code = "NOT_FOUND"; throw e; }
    let followed = false;
    let priv = hit.fromHtml ? null : Boolean(hit.is_private);
    try {
      const fs = await igGet(a.origin + "/api/v1/friendships/show/" + hit.pk + "/");
      followed = Boolean(fs && fs.following);
      if (fs && typeof fs.is_private === "boolean") priv = fs.is_private;
    } catch {}
    return {
      id: String(hit.pk),
      is_private: priv,
      followed_by_viewer: followed,
      followers: 0,
      following: 0,
    };
  }

  async function profile() {
    const url = a.origin + "/api/v1/users/web_profile_info/?username=" + encodeURIComponent(a.username);
    let json = null;
    try {
      json = await igGet(url);
    } catch (e) {
      if (e.code !== "NOT_FOUND") throw e;
    }
    const user = json && json.data && json.data.user;
    if (!user || !user.id) return profileViaSearch();
    return {
      id: String(user.id),
      is_private: Boolean(user.is_private),
      followed_by_viewer: Boolean(user.followed_by_viewer),
      followers: (user.edge_followed_by && user.edge_followed_by.count) || 0,
      following: (user.edge_follow && user.edge_follow.count) || 0,
    };
  }

  async function pull(userId, kind) {
    const out = new Map();
    let maxId = "";
    let page = 0;
    for (;;) {
      let url = a.origin + "/api/v1/friendships/" + userId + "/" + kind + "/?count=" + a.pageSize;
      if (maxId) url += "&max_id=" + encodeURIComponent(maxId);
      const json = await igGet(url);
      const users = Array.isArray(json.users) ? json.users : [];
      for (const u of users) {
        const m = mapUser(u);
        if (m.pk) out.set(m.pk, m);
        if (out.size >= a.maxAmount) break;
      }
      page += 1;
      chrome.runtime.sendMessage({
        __mutual: true, kind: "progress", requestId: a.requestId,
        username: a.username, dataType: kind, fetched: out.size, page,
      });
      maxId = json.next_max_id || "";
      if (!maxId || out.size >= a.maxAmount || !users.length) break;
      await sleep(jitter());
    }
    return { users: Array.from(out.values()), truncated: out.size >= a.maxAmount && Boolean(maxId) };
  }

  let privHint = false;
  try {
    const p = await profile();
    privHint = p.is_private !== false && !p.followed_by_viewer; // null = tidak diketahui
    // is_private dari cara cadangan bisa keliru, jadi jangan langsung ditolak.
    // Coba tarik dulu; hanya jika gagal DAN akun tampak private, lapor PRIVATE_ACCOUNT.
    const result = { counts: { followers: p.followers, following: p.following } };
    const wantFollowing = a.dataType === "following" || a.dataType === "both";
    const wantFollowers = a.dataType === "followers" || a.dataType === "both";
    const truncated = [];
    if (wantFollowing) {
      const r = await pull(p.id, "following");
      result.following = r.users;
      if (r.truncated) truncated.push("following");
      if (wantFollowers) await sleep(jitter());
    }
    if (wantFollowers) {
      const r = await pull(p.id, "followers");
      result.followers = r.users;
      if (r.truncated) truncated.push("followers");
    }
    result.truncated = truncated;
    return result;
  } catch (e) {
    if (privHint && ["NOT_LOGGED_IN", "UNKNOWN", "NOT_FOUND"].includes(e.code)) {
      return { error: "PRIVATE_ACCOUNT" };
    }
    return { error: e.code || "UNKNOWN", message: String(e && e.message || e) };
  }
}
