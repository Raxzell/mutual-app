// MUTU∩L bookmarklet (Mode HP). Dijalankan di tab www.instagram.com yang sudah login.
// Dibangun jadi URL "javascript:..." oleh scripts/build-bookmarklet.js.
//
// Alur:
//   MUTU∩L membuka tab Instagram dengan "job" (akun + jenis daftar) di window.name / hash.
//   Pengguna mengetuk bookmarklet -> data ditarik di tab ini (same-origin, cookie ikut)
//   -> dikirim balik ke tab MUTU∩L lewat window.opener.postMessage.
//   Tanpa opener: tombol "Kirim ke MUTU∩L" membuka MUTU∩L lalu berjabat tangan.
//
// Aturan: tanpa innerHTML (Trusted Types IG), gaya lewat el.style (CSP), maks 2.500 per daftar.
(function () {
  "use strict";
  var SITES = ["https://mutual-byraxzell.vercel.app", "http://127.0.0.1:5173", "http://localhost:5173"];
  var APP_ID = "936619743392459";
  var HARD_MAX = 2500;
  var PAGE = 50;
  var DMIN = 1500, DMAX = 3000;
  var ID = "__mutul_bm";

  if (location.hostname !== "www.instagram.com") {
    alert("MUTU∩L: buka www.instagram.com dulu, lalu ketuk bookmark ini lagi.\nOpen www.instagram.com first, then tap this bookmark again.");
    location.href = "https://www.instagram.com/";
    return;
  }
  if (document.getElementById(ID)) return;

  var en = (navigator.language || "").toLowerCase().indexOf("id") !== 0;
  var T = en ? {
    title: "MUTU∩L · Fetch data", users: "Usernames (2-5, comma separated)", kind: "List",
    k_following: "Following", k_followers: "Followers", k_both: "Both",
    start: "Start", cancel: "Close", send: "Send to MUTU∩L", copy: "Copy data",
    copied: "Copied. Paste it in MUTU∩L.", need2: "Enter 2 to 5 valid usernames.",
    checking: "Checking @{u}…", pulling: "Pulling {k} @{u} · {n}", wait: "Pausing safely…",
    done: "Done. Sending to MUTU∩L…", sent: "Sent. You can switch back to MUTU∩L.",
    sendHint: "Tap the button to open MUTU∩L with this data.",
    private: "private", notfound: "not found", rate: "Instagram is limiting requests. Try later.",
    login: "Log in to Instagram first.", err: "error",
  } : {
    title: "MUTU∩L · Tarik data", users: "Username (2-5, pisahkan koma)", kind: "Daftar",
    k_following: "Following", k_followers: "Followers", k_both: "Keduanya",
    start: "Mulai", cancel: "Tutup", send: "Kirim ke MUTU∩L", copy: "Salin data",
    copied: "Tersalin. Tempel di MUTU∩L.", need2: "Isi 2 sampai 5 username yang valid.",
    checking: "Memeriksa @{u}…", pulling: "Menarik {k} @{u} · {n}", wait: "Jeda aman…",
    done: "Selesai. Mengirim ke MUTU∩L…", sent: "Terkirim. Kembali ke tab MUTU∩L.",
    sendHint: "Ketuk tombol untuk membuka MUTU∩L dengan data ini.",
    private: "private", notfound: "tidak ditemukan", rate: "Instagram membatasi permintaan. Coba lagi nanti.",
    login: "Login ke Instagram dulu.", err: "error",
  };
  function tr(k, v) { return String(T[k]).replace(/\{(\w+)\}/g, function (_, x) { return v && v[x] != null ? v[x] : ""; }); }

  // ---------- job dari MUTU∩L ----------
  function decodeJob(s) {
    try {
      s = s.replace(/-/g, "+").replace(/_/g, "/");
      var j = JSON.parse(decodeURIComponent(escape(atob(s))));
      return j && j.v === 1 ? j : null;
    } catch (e) { return null; }
  }
  var job = null;
  if (/^mutul:/.test(window.name || "")) job = decodeJob(window.name.slice(6));
  if (!job) { var m = location.hash.match(/mutul=([A-Za-z0-9_\-=]+)/); if (m) job = decodeJob(m[1]); }

  // ---------- UI (tanpa innerHTML) ----------
  var dark = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
  var C = dark
    ? { bg: "rgba(28,28,30,.92)", fg: "#F5F5F7", t2: "#98989D", fill: "rgba(118,118,128,.24)", acc: "#0A84FF", line: "rgba(255,255,255,.12)" }
    : { bg: "rgba(255,255,255,.94)", fg: "#1D1D1F", t2: "#6E6E73", fill: "rgba(118,118,128,.12)", acc: "#0071E3", line: "rgba(0,0,0,.08)" };
  function E(tag, css, text) {
    var e = document.createElement(tag);
    if (css) for (var k in css) e.style[k] = css[k];
    if (text != null) e.textContent = text;
    return e;
  }
  var font = '-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter",system-ui,sans-serif';
  var wrap = E("div", { position: "fixed", inset: "0", zIndex: "2147483647", display: "flex", alignItems: "flex-end", justifyContent: "center", background: "rgba(0,0,0,.35)", fontFamily: font });
  wrap.id = ID;
  var card = E("div", { width: "100%", maxWidth: "440px", margin: "12px", padding: "20px", borderRadius: "24px", background: C.bg, color: C.fg, border: "1px solid " + C.line, boxShadow: "0 20px 50px rgba(0,0,0,.3)", backdropFilter: "blur(24px) saturate(180%)", webkitBackdropFilter: "blur(24px) saturate(180%)", boxSizing: "border-box" });
  var h = E("div", { fontSize: "19px", fontWeight: "600", letterSpacing: "-0.02em" }, T.title);
  var lbl1 = E("div", { fontSize: "13px", color: C.t2, margin: "14px 0 6px" }, T.users);
  var inp = E("input", { width: "100%", boxSizing: "border-box", height: "44px", padding: "0 14px", borderRadius: "12px", border: "1px solid transparent", background: C.fill, color: C.fg, fontSize: "16px", outline: "none" });
  inp.autocapitalize = "off"; inp.spellcheck = false; inp.placeholder = "akun1, akun2";
  var lbl2 = E("div", { fontSize: "13px", color: C.t2, margin: "14px 0 6px" }, T.kind);
  var seg = E("div", { display: "flex", gap: "4px", padding: "3px", borderRadius: "12px", background: C.fill });
  var kind = "following";
  var segBtns = {};
  ["following", "followers", "both"].forEach(function (k) {
    var b = E("button", { flex: "1", height: "34px", border: "0", borderRadius: "9px", fontSize: "14px", fontWeight: "500", cursor: "pointer", fontFamily: font }, T["k_" + k]);
    b.type = "button";
    b.onclick = function () { kind = k; paintSeg(); };
    segBtns[k] = b; seg.appendChild(b);
  });
  function paintSeg() {
    for (var k in segBtns) {
      var on = k === kind;
      segBtns[k].style.background = on ? (dark ? "#636366" : "#fff") : "transparent";
      segBtns[k].style.color = C.fg;
      segBtns[k].style.boxShadow = on ? "0 2px 6px rgba(0,0,0,.12)" : "none";
    }
  }
  var bar = E("div", { height: "4px", borderRadius: "4px", background: C.fill, marginTop: "16px", overflow: "hidden", display: "none" });
  var barIn = E("div", { height: "100%", width: "0%", background: C.acc, transition: "width .4s" });
  bar.appendChild(barIn);
  var status = E("div", { fontSize: "13px", color: C.t2, marginTop: "10px", minHeight: "18px", fontVariantNumeric: "tabular-nums" });
  var row = E("div", { display: "flex", gap: "8px", marginTop: "16px" });
  function btn(text, primary) {
    var b = E("button", { flex: "1", height: "46px", border: "0", borderRadius: "999px", fontSize: "16px", fontWeight: "500", cursor: "pointer", fontFamily: font, background: primary ? C.acc : C.fill, color: primary ? "#fff" : C.fg }, text);
    b.type = "button";
    return b;
  }
  var bClose = btn(T.cancel, false);
  var bStart = btn(T.start, true);
  row.appendChild(bClose); row.appendChild(bStart);
  [h, lbl1, inp, lbl2, seg, bar, status, row].forEach(function (x) { card.appendChild(x); });
  wrap.appendChild(card);
  document.body.appendChild(wrap);
  paintSeg();

  if (job) {
    inp.value = (job.u || []).join(", ");
    if (["following", "followers", "both"].indexOf(job.k) >= 0) { kind = job.k; paintSeg(); }
  }

  var cancelled = false;
  bClose.onclick = function () { cancelled = true; wrap.remove(); };

  // ---------- penarik data (sama dengan agen ekstensi) ----------
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var jitter = function () { return DMIN + Math.random() * (DMAX - DMIN); };
  function csrf() { return (document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/) || [])[1] || ""; }
  function fail(code) { var e = new Error(code); e.code = code; return e; }
  async function igGet(path) {
    var res = await fetch(path, { credentials: "include", headers: { "x-ig-app-id": APP_ID, "x-csrftoken": csrf(), "x-requested-with": "XMLHttpRequest" } });
    if (res.status === 401 || res.status === 403) throw fail("NOT_LOGGED_IN");
    if (res.status === 404) throw fail("NOT_FOUND");
    if (res.status === 429) throw fail("RATE_LIMITED");
    if (!res.ok) throw fail("UNKNOWN");
    var j = await res.json();
    if (j && (j.message === "checkpoint_required" || j.checkpoint_url)) throw fail("CHECKPOINT");
    return j;
  }
  function mapUser(u) {
    return { pk: String(u.pk || u.id || ""), username: u.username, full_name: u.full_name || "", profile_pic_url: u.profile_pic_url || "", is_verified: !!u.is_verified, follower_count: null };
  }
  async function findUser(name) {
    try {
      var j = await igGet("/api/v1/users/web_profile_info/?username=" + encodeURIComponent(name));
      var u = j && j.data && j.data.user;
      if (u && u.id) return { id: String(u.id), is_private: !!u.is_private, followed: !!u.followed_by_viewer };
    } catch (e) { if (e.code !== "NOT_FOUND") throw e; }
    var q = encodeURIComponent(name);
    var paths = ["/api/v1/web/search/topsearch/?context=blended&include_reel=false&query=" + q, "/web/search/topsearch/?context=blended&include_reel=false&query=" + q, "/api/v1/users/search/?q=" + q];
    for (var i = 0; i < paths.length; i++) {
      try {
        var r = await igGet(paths[i]);
        var list = (r && r.users) || [];
        for (var k = 0; k < list.length; k++) {
          var x = list[k].user || list[k];
          if (x && String(x.username).toLowerCase() === name && x.pk) {
            var priv = !!x.is_private, fol = false;
            try { var fs = await igGet("/api/v1/friendships/show/" + x.pk + "/"); fol = !!fs.following; if (typeof fs.is_private === "boolean") priv = fs.is_private; } catch (e2) {}
            return { id: String(x.pk), is_private: priv, followed: fol };
          }
        }
      } catch (e) { if (e.code === "RATE_LIMITED" || e.code === "CHECKPOINT" || e.code === "NOT_LOGGED_IN") throw e; }
    }
    // Cadangan terakhir: baca halaman profil (HTML) dan cari ID milik username ini.
    // Status private tidak bisa dipercaya dari HTML, jadi dibiarkan "tidak diketahui" (null).
    var id = await idFromHtml(name);
    if (id) return { id: id, is_private: null, followed: false };
    throw fail("NOT_FOUND");
  }
  async function idFromHtml(name) {
    try {
      var res = await fetch("/" + encodeURIComponent(name) + "/", { credentials: "include" });
      if (!res.ok) return null;
      var html = await res.text();
      var esc = name.replace(/\./g, "\\.");
      var pats = [
        /"profilePage_(\d+)"/,
        /"profile_id":"(\d+)"/,
        new RegExp('"(?:id|pk)":"(\\d+)"[^{}]{0,300}?"username":"' + esc + '"'),
        new RegExp('"username":"' + esc + '"[^{}]{0,300}?"(?:id|pk)":"(\\d+)"'),
      ];
      for (var i = 0; i < pats.length; i++) {
        // semua pola terikat ke pemilik profil, bukan akun yang sedang login ("user_id" sengaja tidak dipakai)
        var m = html.match(pats[i]);
        if (m && m[1]) return m[1];
      }
    } catch (e) {}
    return null;
  }
  async function pull(name, id, k, max, onPage) {
    var out = {}, size = 0, maxId = "";
    for (;;) {
      if (cancelled) throw fail("CANCELLED");
      var url = "/api/v1/friendships/" + id + "/" + k + "/?count=" + PAGE + (maxId ? "&max_id=" + encodeURIComponent(maxId) : "");
      var j = await igGet(url);
      var users = Array.isArray(j.users) ? j.users : [];
      for (var i = 0; i < users.length && size < max; i++) {
        var m = mapUser(users[i]);
        if (m.pk && !out[m.pk]) { out[m.pk] = m; size++; }
      }
      onPage(size);
      maxId = j.next_max_id || "";
      if (!maxId || size >= max || !users.length) break;
      await sleep(jitter());
    }
    var arr = []; for (var p in out) arr.push(out[p]);
    return { users: arr, truncated: size >= max && !!maxId };
  }

  // ---------- kirim ke MUTU∩L ----------
  var payload = null;
  function sendTo(win) {
    SITES.forEach(function (o) { try { win.postMessage(payload, o); } catch (e) {} });
  }
  function deliver() {
    if (window.opener && !window.opener.closed) {
      sendTo(window.opener);
      status.textContent = T.sent;
      bStart.textContent = T.send;
      bStart.onclick = function () { sendTo(window.opener); };
      bStart.disabled = false; bStart.style.opacity = "1";
      return;
    }
    status.textContent = T.sendHint;
    bStart.textContent = T.send;
    bStart.disabled = false; bStart.style.opacity = "1";
    var site = (job && SITES.indexOf(job.o) >= 0) ? job.o : SITES[0];
    bStart.onclick = function () {
      var w = window.open(site + "/#import", "_blank");
      if (!w) return;
      var onMsg = function (ev) {
        if (ev.source === w && SITES.indexOf(ev.origin) >= 0 && ev.data && ev.data.type === "MUTUL_READY") {
          w.postMessage(payload, ev.origin);
          window.removeEventListener("message", onMsg);
          status.textContent = T.sent;
        }
      };
      window.addEventListener("message", onMsg);
    };
    // cadangan: salin ke clipboard
    if (!row.querySelector("[data-copy]")) {
      var bc = btn(T.copy, false);
      bc.setAttribute("data-copy", "1");
      bc.onclick = function () {
        navigator.clipboard.writeText("MUTUL1:" + JSON.stringify(payload)).then(function () { status.textContent = T.copied; });
      };
      row.insertBefore(bc, bStart);
    }
  }

  bStart.onclick = async function () {
    var names = [];
    inp.value.split(/[,\s\n]+/).forEach(function (s) {
      s = s.trim().replace(/^@+/, "").toLowerCase();
      var mm = s.match(/instagram\.com\/([^/?#]+)/); if (mm) s = mm[1];
      if (/^[a-z0-9._]{1,30}$/.test(s) && names.indexOf(s) < 0) names.push(s);
    });
    if (names.length < 2 || names.length > 5) { status.textContent = T.need2; return; }
    var max = Math.max(100, Math.min(HARD_MAX, parseInt(job && job.m, 10) || 1500));
    var kinds = kind === "both" ? ["following", "followers"] : [kind];
    bStart.disabled = true; bStart.style.opacity = ".5"; inp.disabled = true;
    bar.style.display = "block";
    var total = names.length * kinds.length, step = 0;
    var accounts = {};
    for (var i = 0; i < names.length; i++) {
      var u = names[i];
      if (cancelled) return;
      status.textContent = tr("checking", { u: u });
      try {
        var p = await findUser(u);
        var rec = { truncated: [] };
        for (var j = 0; j < kinds.length; j++) {
          var k = kinds[j];
          try {
            var r = await pull(u, p.id, k, max, function (n) {
              status.textContent = tr("pulling", { k: k, u: u, n: n });
              barIn.style.width = ((step + Math.min(0.95, n / max)) / total * 100) + "%";
            });
            rec[k] = r.users;
            if (r.truncated) rec.truncated.push(k);
          } catch (e) {
            // is_private null = tidak diketahui (ID dari HTML): gagal baca daftar dianggap private
            if (p.is_private !== false && !p.followed && (e.code === "NOT_LOGGED_IN" || e.code === "UNKNOWN" || e.code === "NOT_FOUND")) throw fail("PRIVATE_ACCOUNT");
            throw e;
          }
          step++;
          barIn.style.width = (step / total * 100) + "%";
          if (j < kinds.length - 1) { status.textContent = T.wait; await sleep(jitter()); }
        }
        accounts[u] = rec;
      } catch (e) {
        if (e.code === "CANCELLED") return;
        if (e.code === "RATE_LIMITED" || e.code === "CHECKPOINT") { status.textContent = T.rate; accounts[u] = { error: e.code }; break; }
        if (e.code === "NOT_LOGGED_IN") { status.textContent = T.login; return; }
        accounts[u] = { error: e.code || "UNKNOWN" };
        step = (i + 1) * kinds.length;
      }
      if (i < names.length - 1) { status.textContent = T.wait; await sleep(jitter()); }
    }
    barIn.style.width = "100%";
    payload = { type: "MUTUL_IMPORT", v: 1, names: names, kinds: kinds, maxAmount: max, mode: job && job.mode, accounts: accounts };
    status.textContent = T.done;
    deliver();
  };

  if (job && job.auto) bStart.onclick();
})();
