"""Operasi himpunan untuk mencari irisan akun."""
from collections import Counter
from typing import Any, Callable, Dict, List, Optional

MODES = ("same_following", "same_followers", "true_mutual", "exclusive", "custom")

# Data apa yang dibutuhkan tiap mode (supaya request IG seminimal mungkin)
REQUIRED = {
    "same_following": ("following",),
    "same_followers": ("followers",),
    "true_mutual": ("followers", "following"),
    "exclusive": ("following",),
    "custom": ("followers", "following"),
}

# Aturan custom: bangun himpunan C untuk satu target T
# fo = T_following (T follow C), fr = T_followers (C follow T)
CUSTOM_RULES: Dict[str, Callable[[set, set], set]] = {
    "two_way": lambda fo, fr: fo & fr,           # saling follow
    "one_way_outgoing": lambda fo, fr: fo - fr,  # T follow C, C tidak followback
    "one_way_incoming": lambda fo, fr: fr - fo,  # C follow T, T tidak followback
    "any_connection": lambda fo, fr: fo | fr,    # following ATAU followers
    # aturan longgar, dipakai untuk relasi asimetris per akun
    "following": lambda fo, fr: set(fo),         # T follow C (followback bebas)
    "followers": lambda fo, fr: set(fr),         # C follow T (followback bebas)
}


def _count_overlap(sets: Dict[str, set]) -> Counter:
    c = Counter()
    for s in sets.values():
        c.update(s)
    return c


def _relation(rels: Dict[str, Dict[str, Any]], pk: str) -> Optional[str]:
    """Status relasi C terhadap satu target.

    mutual   = saling follow
    outgoing = target follow C, C tidak followback
    incoming = C follow target, target tidak followback
    following / followers = hanya satu daftar yang ditarik, followback tidak diketahui
    """
    has_fo = "following" in rels
    has_fr = "followers" in rels
    fo = has_fo and pk in rels["following"]
    fr = has_fr and pk in rels["followers"]
    if has_fo and has_fr:
        if fo and fr:
            return "mutual"
        if fo:
            return "outgoing"
        if fr:
            return "incoming"
        return None
    if fo:
        return "following"
    if fr:
        return "followers"
    return None


def resolve_custom_rules(
    names: List[str],
    custom_rule: Optional[str],
    custom_rules: Optional[Dict[str, str]],
) -> Dict[str, str]:
    """Aturan final per target. custom_rules (per akun) menimpa custom_rule (umum)."""
    default = custom_rule or "two_way"
    if default not in CUSTOM_RULES:
        raise ValueError(f"custom_rule tidak dikenal: {default}")
    per = {k.strip().lstrip("@").lower(): v for k, v in (custom_rules or {}).items()}
    out = {}
    for nm in names:
        rule = per.get(nm, default)
        if rule not in CUSTOM_RULES:
            raise ValueError(f"Aturan untuk @{nm} tidak dikenal: {rule}")
        out[nm] = rule
    return out


def find_matches(
    data: Dict[str, Dict[str, Dict[str, Dict[str, Any]]]],
    mode: str,
    min_overlap: Optional[int] = None,
    exclude_verified: bool = False,
    max_followers: Optional[int] = None,
    custom_rule: Optional[str] = None,
    custom_rules: Optional[Dict[str, str]] = None,
) -> List[Dict[str, Any]]:
    """
    data: {username: {"followers": {pk: user}, "following": {pk: user}}}
    Urutan dict = urutan input (akun pertama = A).
    """
    if mode not in MODES:
        raise ValueError(f"Mode tidak dikenal: {mode}")
    names = list(data.keys())
    n = len(names)
    if n < 2:
        raise ValueError("Butuh minimal 2 akun yang berhasil ditarik.")

    # lookup metadata semua user
    meta: Dict[str, Dict[str, Any]] = {}
    for rels in data.values():
        for rel in rels.values():
            meta.update(rel)

    overlap: Dict[str, int] = {}
    present_in: Dict[str, List[str]] = {}
    rules_used: Optional[Dict[str, str]] = None

    if mode == "exclusive":
        first, others = names[0], names[1:]
        union_others = set()
        for o in others:
            union_others |= set(data[o]["following"])
        pks = set(data[first]["following"]) - union_others
        overlap = {pk: 1 for pk in pks}
        present_in = {pk: [first] for pk in pks}
    else:
        sets: Dict[str, set] = {}
        if mode == "custom":
            rules_used = resolve_custom_rules(names, custom_rule, custom_rules)
        for name in names:
            if mode == "same_following":
                sets[name] = set(data[name]["following"])
            elif mode == "same_followers":
                sets[name] = set(data[name]["followers"])
            elif mode == "true_mutual":
                sets[name] = set(data[name]["followers"]) & set(data[name]["following"])
            else:  # custom
                fo = set(data[name]["following"])
                fr = set(data[name]["followers"])
                sets[name] = CUSTOM_RULES[rules_used[name]](fo, fr)
        counts = _count_overlap(sets)
        threshold = n if min_overlap is None else max(2, min(min_overlap, n))
        for pk, c in counts.items():
            if c >= threshold:
                overlap[pk] = c
                present_in[pk] = [nm for nm in names if pk in sets[nm]]

    # buang akun target sendiri dari hasil
    target_names = {nm.lower() for nm in names}

    results = []
    for pk, count in overlap.items():
        u = meta.get(pk)
        if not u or u["username"].lower() in target_names:
            continue
        if exclude_verified and u.get("is_verified"):
            continue
        fc = u.get("follower_count")
        if max_followers is not None and fc is not None and fc > max_followers:
            continue  # follower_count tidak diketahui -> tetap ditampilkan
        relations = {}
        for nm in present_in[pk]:
            r = _relation(data[nm], pk)
            if r:
                relations[nm] = r
        results.append({
            **u,
            "overlap_count": count,
            "found_in": present_in[pk],
            "relations": relations,
        })

    results.sort(key=lambda r: (-r["overlap_count"], r["username"]))
    return results
