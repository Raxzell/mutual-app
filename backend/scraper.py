"""Scraper Instagram (instagrapi) dengan cache 24 jam dan pengaman rate-limit."""
import json
import os
import random
import re
import threading
import time
from pathlib import Path
from typing import Any, Callable, Dict, Optional, Tuple
from urllib.parse import unquote

from dotenv import load_dotenv
from instagrapi import Client
from instagrapi.exceptions import (
    ChallengeRequired,
    LoginRequired,
    PleaseWaitFewMinutes,
    RateLimitError,
    UserNotFound,
)

BASE_DIR = Path(__file__).resolve().parent.parent
SESSION_FILE = BASE_DIR / "backend" / "session.json"
CACHE_DIR = BASE_DIR / "cache"
CACHE_TTL = 24 * 60 * 60  # 24 jam
DEFAULT_MAX_AMOUNT = 1500  # default jika request tidak mengirim max_amount
MAX_AMOUNT_CAP = 100_000   # batas atas yang diterima API (0 = full scrape)
DELAY_RANGE = (2.0, 4.0)

load_dotenv(BASE_DIR / ".env")

_client: Client | None = None
_lock = threading.Lock()


# ---------- Error ----------
class ScrapeError(Exception):
    """Error yang pesannya aman ditampilkan ke user."""


class PrivateAccountError(ScrapeError):
    pass


class UserNotFoundError(ScrapeError):
    pass


# ---------- Util ----------
def _sleep():
    time.sleep(random.uniform(*DELAY_RANGE))


def normalize_username(username: str) -> str:
    u = username.strip().lstrip("@").lower()
    if not re.fullmatch(r"[a-z0-9._]{1,30}", u):
        raise ScrapeError(f"Username tidak valid: '{username}'")
    return u


# ---------- Login ----------
def get_client() -> Client:
    """Login sekali, simpan sesi ke backend/session.json, pakai ulang berikutnya."""
    global _client
    if _client is not None:
        return _client

    sessionid = unquote((os.getenv("IG_SESSIONID") or "").strip().strip('"'))
    user = os.getenv("IG_USERNAME")
    pwd = os.getenv("IG_PASSWORD")
    if not sessionid and not (user and pwd):
        raise ScrapeError(
            "Isi IG_SESSIONID (disarankan) atau IG_USERNAME + IG_PASSWORD di file .env"
        )

    cl = Client()
    cl.delay_range = list(DELAY_RANGE)  # jeda bawaan antar request instagrapi

    def fresh_client() -> Client:
        c = Client()
        c.delay_range = list(DELAY_RANGE)
        return c

    def try_session_file() -> bool:
        """Pakai sesi tersimpan jika masih hidup."""
        if not SESSION_FILE.exists():
            return False
        try:
            cl.load_settings(str(SESSION_FILE))
            cl.get_timeline_feed()
            return True
        except Exception:
            return False

    try:
        logged_in = False
        errors = []

        # 1) Metode utama: sessionid
        if sessionid:
            try:
                cl.login_by_sessionid(sessionid)
                logged_in = True
            except (ChallengeRequired, PleaseWaitFewMinutes, RateLimitError):
                raise
            except Exception as e:
                errors.append(f"sessionid: {e}")

        # 2) Sesi tersimpan di session.json
        if not logged_in:
            cl = fresh_client()
            logged_in = try_session_file()

        # 3) Cadangan: username + password
        if not logged_in and user and pwd:
            try:
                cl = fresh_client()
                cl.login(user, pwd)
                logged_in = True
            except (ChallengeRequired, PleaseWaitFewMinutes, RateLimitError):
                raise
            except Exception as e:
                errors.append(f"password: {e}")

        if not logged_in:
            raise ScrapeError(
                "Login gagal. Perbarui IG_SESSIONID di .env (ambil dari cookie "
                "'sessionid' browser yang sedang login). Detail: " + "; ".join(errors)
            )
        cl.dump_settings(str(SESSION_FILE))
    except ChallengeRequired:
        raise ScrapeError(
            "Instagram meminta verifikasi (checkpoint). Buka akun tumbal di "
            "aplikasi IG, setujui login, lalu coba lagi."
        )
    except (PleaseWaitFewMinutes, RateLimitError):
        raise ScrapeError("Instagram membatasi login. Tunggu beberapa menit.")
    except ScrapeError:
        raise
    except Exception as e:
        raise ScrapeError(f"Login gagal: {e}")

    _client = cl
    return cl


# ---------- Cache ----------
def _cache_path(username: str, kind: str) -> Path:
    return CACHE_DIR / f"{username}_{kind}.json"


def _read_cache(username: str, kind: str):
    p = _cache_path(username, kind)
    if not p.exists():
        return None
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None
    if time.time() - data.get("fetched_at", 0) > CACHE_TTL:
        return None
    return data


def _write_cache(username: str, kind: str, users: Dict[str, Any], truncated: bool, limit: int = 0):
    CACHE_DIR.mkdir(exist_ok=True)
    payload = {
        "fetched_at": time.time(),
        "truncated": truncated,
        "limit": limit,  # 0 = full scrape
        "users": users,
    }
    _cache_path(username, kind).write_text(
        json.dumps(payload, ensure_ascii=False), encoding="utf-8"
    )


def _cache_covers(cached: dict, max_amount: int) -> bool:
    """Cache hanya dipakai jika isinya cukup untuk batas yang diminta.

    Contoh: cache ditarik dengan batas 1500 dan terpotong, lalu user minta
    5000 atau full scrape -> cache tidak cukup, harus tarik ulang.
    """
    if not cached.get("truncated"):
        return True  # data lengkap, cocok untuk batas berapa pun
    old = cached.get("limit", DEFAULT_MAX_AMOUNT)
    if max_amount == 0:
        return old == 0
    return old == 0 or old >= max_amount


def is_cached(username: str, kind: str, max_amount: int = DEFAULT_MAX_AMOUNT) -> bool:
    cached = _read_cache(normalize_username(username), kind)
    return bool(cached) and _cache_covers(cached, max_amount)


# ---------- Profil (jumlah followers/following) ----------
def _profile_path(username: str) -> Path:
    return CACHE_DIR / f"{username}_profile.json"


def _fetch_profile(cl: Client, username: str) -> Dict[str, Any]:
    try:
        info = cl.user_info_by_username(username)
    except UserNotFound:
        raise UserNotFoundError(f"Akun @{username} tidak ditemukan.")
    except (PleaseWaitFewMinutes, RateLimitError):
        raise ScrapeError("Kena rate-limit Instagram. Tunggu beberapa menit.")
    except ChallengeRequired:
        raise ScrapeError("Instagram meminta verifikasi (checkpoint) pada akun tumbal.")
    except Exception as e:
        if "not found" in str(e).lower() or "404" in str(e):
            raise UserNotFoundError(f"Akun @{username} tidak ditemukan.")
        raise ScrapeError(f"Gagal membaca @{username}: {e}")
    return {
        "pk": str(info.pk),
        "username": info.username,
        "is_private": bool(info.is_private),
        "follower_count": info.follower_count,
        "following_count": info.following_count,
        "fetched_at": time.time(),
    }


def get_profile(username: str, force_refresh: bool = False) -> Dict[str, Any]:
    """Info dasar akun target (pk, private, jumlah followers/following), cache 24 jam."""
    username = normalize_username(username)
    p = _profile_path(username)
    if not force_refresh and p.exists():
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
            if time.time() - data.get("fetched_at", 0) <= CACHE_TTL:
                return data
        except (OSError, json.JSONDecodeError):
            pass
    with _lock:
        data = _fetch_profile(get_client(), username)
    CACHE_DIR.mkdir(exist_ok=True)
    p.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


# ---------- Scrape ----------
def _to_dict(u) -> Dict[str, Any]:
    return {
        "pk": str(u.pk),
        "username": u.username,
        "full_name": getattr(u, "full_name", "") or "",
        "profile_pic_url": str(getattr(u, "profile_pic_url", "") or ""),
        "is_verified": bool(getattr(u, "is_verified", False)),
        # Endpoint list tidak memberi follower_count; None = tidak diketahui.
        "follower_count": getattr(u, "follower_count", None),
    }


def _resolve_user(cl: Client, username: str) -> str:
    """Cek akun ada / tidak private; kembalikan user id.

    Dipanggil saat _lock sudah dipegang, jadi profil ditulis langsung di sini.
    """
    p = _profile_path(username)
    info = None
    if p.exists():
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
            if time.time() - data.get("fetched_at", 0) <= CACHE_TTL:
                info = data
        except (OSError, json.JSONDecodeError):
            pass
    if info is None:
        info = _fetch_profile(cl, username)
        CACHE_DIR.mkdir(exist_ok=True)
        p.write_text(json.dumps(info, ensure_ascii=False), encoding="utf-8")

    if info["is_private"]:
        followed = False
        try:
            rel = cl.user_friendship_v1(info["pk"])
            followed = bool(getattr(rel, "following", False))
        except Exception:
            pass
        if not followed:
            raise PrivateAccountError(
                f"Akun @{username} private dan tidak di-follow oleh akun tumbal."
            )
    return str(info["pk"])


def get_relation(
    username: str,
    kind: str,  # "followers" | "following"
    force_refresh: bool = False,
    max_amount: int = DEFAULT_MAX_AMOUNT,
    on_stage: Optional[Callable[[str], None]] = None,
) -> Tuple[Dict[str, Dict[str, Any]], bool, bool]:
    """Return (users {pk: data}, from_cache, truncated).

    on_stage(stage) dipanggil di tiap tahap: "cache", "login",
    "resolve", "fetch", "done". Dipakai untuk progres streaming.
    """
    if kind not in ("followers", "following"):
        raise ValueError("kind harus 'followers' atau 'following'")
    username = normalize_username(username)

    def stage(name: str):
        if on_stage:
            try:
                on_stage(name)
            except Exception:
                pass  # progres tidak boleh merusak scraping

    max_amount = max(0, int(max_amount))  # 0 = full scrape (tanpa batas)

    if not force_refresh:
        cached = _read_cache(username, kind)
        if cached and _cache_covers(cached, max_amount):
            stage("cache")
            return cached["users"], True, cached.get("truncated", False)

    with _lock:  # satu request IG pada satu waktu
        stage("login")
        cl = get_client()
        stage("resolve")
        user_id = _resolve_user(cl, username)
        _sleep()
        stage("fetch")
        try:
            fn = cl.user_followers if kind == "followers" else cl.user_following
            raw = fn(user_id, amount=max_amount)
        except (PleaseWaitFewMinutes, RateLimitError):
            raise ScrapeError("Kena rate-limit Instagram. Tunggu beberapa menit.")
        except ChallengeRequired:
            raise ScrapeError("Instagram meminta verifikasi (checkpoint) pada akun tumbal.")
        except Exception as e:
            raise ScrapeError(f"Gagal menarik {kind} @{username}: {e}")
        _sleep()

    items = raw.values() if isinstance(raw, dict) else raw
    users = {}
    for u in items:
        d = _to_dict(u)
        users[d["pk"]] = d
    truncated = max_amount > 0 and len(users) >= max_amount
    _write_cache(username, kind, users, truncated, max_amount)
    stage("done")
    return users, False, truncated
