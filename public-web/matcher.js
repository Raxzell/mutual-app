// MUTU∩L matcher: port dari backend/matcher.py ke JavaScript murni.
// Struktur input & output sama dengan versi Python.
//
// data: { username: { followers: {pk: user}, following: {pk: user} } }
// Urutan key = urutan input (akun pertama = A).
(function (root) {
  "use strict";

  const MODES = ["same_following", "same_followers", "true_mutual", "exclusive", "custom"];

  // Data apa yang dibutuhkan tiap mode (supaya request ke IG seminimal mungkin)
  const REQUIRED = {
    same_following: ["following"],
    same_followers: ["followers"],
    true_mutual: ["followers", "following"],
    exclusive: ["following"],
    custom: ["followers", "following"],
  };

  const keys = (o) => new Set(Object.keys(o || {}));
  const inter = (a, b) => new Set([...a].filter((x) => b.has(x)));
  const minus = (a, b) => new Set([...a].filter((x) => !b.has(x)));
  const union = (a, b) => new Set([...a, ...b]);

  // fo = T_following (T follow C), fr = T_followers (C follow T)
  const CUSTOM_RULES = {
    two_way: (fo, fr) => inter(fo, fr),            // saling follow
    one_way_outgoing: (fo, fr) => minus(fo, fr),   // T follow C, C tidak followback
    one_way_incoming: (fo, fr) => minus(fr, fo),   // C follow T, T tidak followback
    any_connection: (fo, fr) => union(fo, fr),     // following ATAU followers
    following: (fo) => new Set(fo),                // T follow C (followback bebas)
    followers: (fo, fr) => new Set(fr),            // C follow T (followback bebas)
  };

  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  /** Status relasi C terhadap satu target (mutual/outgoing/incoming/following/followers). */
  function relation(rels, pk) {
    const hasFo = has(rels, "following");
    const hasFr = has(rels, "followers");
    const fo = hasFo && has(rels.following, pk);
    const fr = hasFr && has(rels.followers, pk);
    if (hasFo && hasFr) {
      if (fo && fr) return "mutual";
      if (fo) return "outgoing";
      if (fr) return "incoming";
      return null;
    }
    if (fo) return "following";
    if (fr) return "followers";
    return null;
  }

  function resolveCustomRules(names, customRule, customRules) {
    const def = customRule || "two_way";
    if (!has(CUSTOM_RULES, def)) throw new Error("custom_rule tidak dikenal: " + def);
    const per = {};
    Object.entries(customRules || {}).forEach(([k, v]) => {
      per[k.trim().replace(/^@+/, "").toLowerCase()] = v;
    });
    const out = {};
    names.forEach((nm) => {
      const rule = has(per, nm) ? per[nm] : def;
      if (!has(CUSTOM_RULES, rule)) throw new Error("Aturan untuk @" + nm + " tidak dikenal: " + rule);
      out[nm] = rule;
    });
    return out;
  }

  /**
   * @param {object} data
   * @param {object} opts {mode, minOverlap, excludeVerified, maxFollowers, customRule, customRules}
   * @returns {Array} hasil, urut: overlap_count turun, lalu username naik
   */
  function findMatches(data, opts) {
    const o = opts || {};
    const mode = o.mode;
    if (!MODES.includes(mode)) throw new Error("Mode tidak dikenal: " + mode);
    const names = Object.keys(data);
    const n = names.length;
    if (n < 2) throw new Error("Butuh minimal 2 akun yang berhasil ditarik.");

    // lookup metadata semua user
    const meta = {};
    names.forEach((nm) => {
      ["followers", "following"].forEach((k) => {
        const rel = data[nm][k];
        if (rel) Object.assign(meta, rel);
      });
    });

    const overlap = {};
    const presentIn = {};

    if (mode === "exclusive") {
      const first = names[0];
      const unionOthers = new Set();
      names.slice(1).forEach((nm) => keys(data[nm].following).forEach((pk) => unionOthers.add(pk)));
      keys(data[first].following).forEach((pk) => {
        if (!unionOthers.has(pk)) {
          overlap[pk] = 1;
          presentIn[pk] = [first];
        }
      });
    } else {
      const sets = {};
      const rules = mode === "custom" ? resolveCustomRules(names, o.customRule, o.customRules) : null;
      names.forEach((nm) => {
        if (mode === "same_following") sets[nm] = keys(data[nm].following);
        else if (mode === "same_followers") sets[nm] = keys(data[nm].followers);
        else if (mode === "true_mutual") sets[nm] = inter(keys(data[nm].followers), keys(data[nm].following));
        else sets[nm] = CUSTOM_RULES[rules[nm]](keys(data[nm].following), keys(data[nm].followers));
      });
      const counts = {};
      names.forEach((nm) => sets[nm].forEach((pk) => { counts[pk] = (counts[pk] || 0) + 1; }));
      const threshold = o.minOverlap == null ? n : Math.max(2, Math.min(o.minOverlap, n));
      Object.entries(counts).forEach(([pk, c]) => {
        if (c >= threshold) {
          overlap[pk] = c;
          presentIn[pk] = names.filter((nm) => sets[nm].has(pk));
        }
      });
    }

    // buang akun target sendiri dari hasil
    const targets = new Set(names.map((x) => x.toLowerCase()));
    const results = [];
    Object.entries(overlap).forEach(([pk, count]) => {
      const u = meta[pk];
      if (!u || targets.has(String(u.username).toLowerCase())) return;
      if (o.excludeVerified && u.is_verified) return;
      const fc = u.follower_count;
      if (o.maxFollowers != null && fc != null && fc > o.maxFollowers) return; // fc tak diketahui -> tetap tampil
      const relations = {};
      presentIn[pk].forEach((nm) => {
        const r = relation(data[nm], pk);
        if (r) relations[nm] = r;
      });
      results.push({ ...u, overlap_count: count, found_in: presentIn[pk], relations });
    });

    results.sort((a, b) => {
      if (a.overlap_count !== b.overlap_count) return b.overlap_count - a.overlap_count;
      return a.username < b.username ? -1 : a.username > b.username ? 1 : 0;
    });
    return results;
  }

  const api = { MODES, REQUIRED, CUSTOM_RULES, findMatches, resolveCustomRules };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MutualMatcher = api;
})(typeof self !== "undefined" ? self : this);
