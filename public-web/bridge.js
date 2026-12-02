// MUTU∩L bridge klien: komunikasi dengan Chrome Extension, cache IndexedDB (6 jam),
// dan kuota harian di localStorage. Tidak ada request ke server mana pun.
(function (root) {
  "use strict";

  const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
  const QUOTA_KEY = "mutual-quota-v1";
  const DAY_MS = 24 * 60 * 60 * 1000;
  const DB_NAME = "mutual-cache";
  const STORE = "lists";
  const PING_TIMEOUT_MS = 2500;

  function create(opts) {
    const extensionId = opts.extensionId;
    const maxQuota = opts.dailyQuota;

    // ---------------------------------------------------------------
    // Ekstensi (port)
    // ---------------------------------------------------------------
    const hasChrome = () => typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.connect === "function";

    function connect() {
      if (!hasChrome()) return null;
      try {
        return chrome.runtime.connect(extensionId, { name: "mutul-bridge" });
      } catch {
        return null;
      }
    }

    let reqSeq = 0;
    const newId = () => `r${Date.now().toString(36)}${(reqSeq++).toString(36)}`;

    /** Cek ekstensi terpasang + login Instagram. Selalu resolve. */
    function ping() {
      return new Promise((resolve) => {
        const port = connect();
        if (!port) return resolve({ installed: false, loggedIn: false });
        const id = newId();
        let done = false;
        const finish = (v) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          try { port.disconnect(); } catch {}
          resolve(v);
        };
        const timer = setTimeout(() => finish({ installed: false, loggedIn: false }), PING_TIMEOUT_MS);
        port.onMessage.addListener((m) => {
          if (m && m.type === "PONG" && m.requestId === id) finish({ installed: !!m.installed, loggedIn: !!m.loggedIn });
        });
        // ekstensi tidak ada -> port langsung terputus
        port.onDisconnect.addListener(() => { void chrome.runtime.lastError; finish({ installed: false, loggedIn: false }); });
        port.postMessage({ type: "PING", requestId: id });
      });
    }

    /** Buka satu port untuk satu sesi pencarian. Permintaan dijalankan berurutan. */
    function open() {
      const port = connect();
      const pending = new Map(); // requestId -> {resolve, reject, onProgress}
      let closed = false;

      const failAll = (code) => {
        pending.forEach((p) => p.reject(Object.assign(new Error(code), { code })));
        pending.clear();
      };

      if (port) {
        port.onMessage.addListener((m) => {
          const p = m && pending.get(m.requestId);
          if (!p) return;
          if (m.type === "PROGRESS") {
            p.onProgress && p.onProgress(m);
          } else if (m.type === "RESULT") {
            pending.delete(m.requestId);
            p.resolve(m);
          } else if (m.type === "ERROR") {
            pending.delete(m.requestId);
            p.reject(Object.assign(new Error(m.message || m.error || "ERROR"), { code: m.error || "UNKNOWN" }));
          }
        });
        port.onDisconnect.addListener(() => { void chrome.runtime.lastError; if (!closed) failAll("BRIDGE_LOST"); closed = true; });
      }

      function fetchUser(username, dataType, maxAmount, onProgress) {
        if (!port || closed) return Promise.reject(Object.assign(new Error("BRIDGE_LOST"), { code: "BRIDGE_LOST" }));
        return new Promise((resolve, reject) => {
          const requestId = newId();
          pending.set(requestId, { resolve, reject, onProgress });
          port.postMessage({ type: "FETCH_USER_DATA", requestId, username, dataType, maxAmount });
        });
      }

      function close() {
        closed = true;
        failAll("BRIDGE_LOST");
        try { port && port.disconnect(); } catch {}
      }

      return { fetchUser, close };
    }

    // ---------------------------------------------------------------
    // Kuota harian (localStorage). Pengingat sopan, bukan pengaman:
    // batas sungguhan (jeda & maks. data) dipaksa di dalam ekstensi.
    // ---------------------------------------------------------------
    function readQuota() {
      try {
        const v = JSON.parse(localStorage.getItem(QUOTA_KEY) || "null");
        if (v && Number.isFinite(v.used) && Number.isFinite(v.resetAt) && Date.now() < v.resetAt) return v;
      } catch {}
      return { used: 0, resetAt: 0 };
    }

    const quota = {
      get() {
        const q = readQuota();
        return { used: q.used, max: maxQuota, remaining: Math.max(0, maxQuota - q.used), resetAt: q.resetAt };
      },
      consume() {
        const q = readQuota();
        const next = { used: q.used + 1, resetAt: q.resetAt || Date.now() + DAY_MS };
        try { localStorage.setItem(QUOTA_KEY, JSON.stringify(next)); } catch {}
        return quota.get();
      },
    };

    // ---------------------------------------------------------------
    // Cache IndexedDB, TTL 6 jam
    // ---------------------------------------------------------------
    let dbp = null;
    function db() {
      if (!dbp) {
        dbp = new Promise((resolve, reject) => {
          if (typeof indexedDB === "undefined") return reject(new Error("no idb"));
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "key" });
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
      return dbp;
    }

    function tx(mode, fn) {
      return db().then((d) => new Promise((resolve, reject) => {
        const t = d.transaction(STORE, mode);
        const r = fn(t.objectStore(STORE));
        t.oncomplete = () => resolve(r && r.result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      }));
    }

    const cache = {
      /** Entri valid: belum 6 jam, dan tidak terpotong oleh batas yang lebih kecil dari yang diminta. */
      async get(username, kind, maxAmount) {
        try {
          const e = await tx("readonly", (s) => s.get(`${username}|${kind}`));
          if (!e) return null;
          if (Date.now() - e.ts > CACHE_TTL_MS) return null;
          if (e.truncated && e.maxAmount < maxAmount) return null;
          return e;
        } catch {
          return null;
        }
      },
      async set(username, kind, users, truncated, maxAmount) {
        try {
          await tx("readwrite", (s) => s.put({
            key: `${username}|${kind}`, username, kind, users, truncated: !!truncated, maxAmount, ts: Date.now(),
          }));
          await cache.prune();
        } catch {}
      },
      /** Buang entri kedaluwarsa. */
      async prune() {
        try {
          await tx("readwrite", (s) => {
            const req = s.openCursor();
            req.onsuccess = () => {
              const c = req.result;
              if (!c) return;
              if (Date.now() - c.value.ts > CACHE_TTL_MS) c.delete();
              c.continue();
            };
            return req;
          });
        } catch {}
      },
      async clear() {
        try { await tx("readwrite", (s) => s.clear()); } catch {}
      },
    };

    return { ping, open, quota, cache };
  }

  root.MutualBridge = { create };
})(self);
