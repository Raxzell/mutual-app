import json
import queue
import threading
from pathlib import Path
from typing import Callable, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import matcher, scraper

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

app = FastAPI(title="MUTU∩L")

# Porsi progres: penarikan data 0-90%, pencocokan 90-100%
FETCH_SHARE = 90.0
# Posisi relatif di dalam satu langkah penarikan untuk tiap tahap scraper
STAGE_POS = {"start": 0.0, "login": 0.05, "resolve": 0.15, "fetch": 0.35}
STAGE_TEXT = {
    "start": "Mengambil {what} {label}…",
    "login": "Masuk ke Instagram… {label}",
    "resolve": "Memeriksa akun {label}…",
    "fetch": "Menarik {what} {label}…",
}


class CheckRequest(BaseModel):
    usernames: List[str] = Field(..., min_length=2, max_length=5)
    mode: str = "same_following"
    min_overlap: Optional[int] = Field(None, ge=2, le=5)
    exclude_verified: bool = False
    max_followers: Optional[int] = Field(None, ge=0)
    force_refresh: bool = False
    # Batas data per akun per daftar. 0 = full scrape (tanpa batas)
    max_amount: int = Field(scraper.DEFAULT_MAX_AMOUNT, ge=0, le=scraper.MAX_AMOUNT_CAP)
    # Mode custom: aturan umum + (opsional) aturan per akun {username: rule}
    custom_rule: Optional[str] = "two_way"
    custom_rules: Optional[Dict[str, str]] = None


ProgressFn = Callable[[dict], None]


def _validate(req: CheckRequest):
    if req.mode not in matcher.MODES:
        raise HTTPException(400, f"Mode harus salah satu dari {matcher.MODES}")
    if req.mode == "custom":
        rules = matcher.CUSTOM_RULES
        if (req.custom_rule or "two_way") not in rules:
            raise HTTPException(400, f"custom_rule harus salah satu dari {tuple(rules)}")
        for u, r in (req.custom_rules or {}).items():
            if r not in rules:
                raise HTTPException(400, f"Aturan untuk @{u} harus salah satu dari {tuple(rules)}")


def _process(req: CheckRequest, progress: Optional[ProgressFn] = None) -> dict:
    """Logika inti. progress(event) dipanggil di tiap tahap (opsional)."""

    def emit(pct: float, message: str, ceil: Optional[float] = None, **extra):
        if progress:
            progress({
                "type": "progress",
                "pct": round(pct, 1),
                "ceil": round(ceil if ceil is not None else pct, 1),
                "message": message,
                **extra,
            })

    # normalisasi + buang duplikat, urutan dipertahankan
    names: List[str] = []
    failed: List[Dict[str, str]] = []
    for raw in req.usernames:
        try:
            u = scraper.normalize_username(raw)
        except scraper.ScrapeError as e:
            failed.append({"username": raw, "reason": str(e), "code": "invalid"})
            continue
        if u not in names:
            names.append(u)

    data: Dict[str, Dict[str, dict]] = {}
    cache_status: Dict[str, str] = {}
    truncated: List[str] = []
    needed = matcher.REQUIRED[req.mode]
    total_steps = max(1, len(names) * len(needed))
    step_span = FETCH_SHARE / total_steps
    step = 0

    emit(0, "Menyiapkan…", ceil=1, stage="prepare")

    for idx, u in enumerate(names, start=1):
        try:
            rels, sources = {}, []
            for kind in needed:
                base = step * step_span
                end = base + step_span
                label = f"@{u} ({idx}/{len(names)})"
                what = "data" if len(needed) == 1 else kind

                def on_stage(stage: str, base=base, end=end, label=label, what=what):
                    if stage in STAGE_POS:
                        emit(
                            base + STAGE_POS[stage] * step_span,
                            STAGE_TEXT[stage].format(what=what, label=label),
                            ceil=end - 0.5,
                            account=u, index=idx, total=len(names), stage=stage, what=what,
                        )

                on_stage("start")
                users, from_cache, trunc = scraper.get_relation(
                    u, kind, req.force_refresh, req.max_amount, on_stage=on_stage
                )
                rels[kind] = users
                sources.append(from_cache)
                if trunc and u not in truncated:
                    truncated.append(u)
                step += 1
                emit(
                    step * step_span,
                    f"{'Dari cache' if from_cache else 'Selesai'}: {what} {label}",
                    account=u, index=idx, total=len(names),
                    stage="done", source="cache" if from_cache else "live", what=what,
                )
            data[u] = rels
            cache_status[u] = "cache" if all(sources) else "live"
        except scraper.ScrapeError as e:
            if isinstance(e, scraper.PrivateAccountError):
                code = "private"
            elif isinstance(e, scraper.UserNotFoundError):
                code = "not_found"
            else:
                code = "error"
            failed.append({"username": u, "reason": str(e), "code": code})
        except Exception as e:  # jangan biarkan satu akun merusak semuanya
            failed.append({"username": u, "reason": f"Error tak terduga: {e}", "code": "error"})
        finally:
            # akun gagal: lompati sisa langkahnya agar progres tetap naik
            step = idx * len(needed)

    if len(data) < 2:
        emit(100, "Selesai dengan kendala.", stage="partial")
        return {
            "results": [],
            "total": 0,
            "mode": req.mode,
            "cache_status": cache_status,
            "failed": failed,
            "truncated": truncated,
        "max_amount": req.max_amount,
            "message": "Kurang dari 2 akun berhasil ditarik, irisan tidak bisa dihitung.",
        }

    emit(FETCH_SHARE + 2, "Menghitung irisan…", ceil=99, stage="match")
    results = matcher.find_matches(
        data,
        mode=req.mode,
        min_overlap=req.min_overlap,
        exclude_verified=req.exclude_verified,
        max_followers=req.max_followers,
        custom_rule=req.custom_rule,
        custom_rules=req.custom_rules,
    )
    emit(100, f"Selesai. {len(results)} akun ditemukan.", stage="complete")
    return {
        "results": results,
        "total": len(results),
        "mode": req.mode,
        "cache_status": cache_status,
        "failed": failed,
        "truncated": truncated,
        "max_amount": req.max_amount,
        "message": None,
    }


@app.post("/api/check-mutual")
def check_mutual(req: CheckRequest):
    _validate(req)
    return _process(req)


LARGE_FETCH = 2500  # di atas angka ini frontend meminta konfirmasi


class PreflightRequest(BaseModel):
    usernames: List[str] = Field(..., min_length=1, max_length=5)
    mode: str = "same_following"
    max_amount: int = Field(scraper.DEFAULT_MAX_AMOUNT, ge=0, le=scraper.MAX_AMOUNT_CAP)
    force_refresh: bool = False


@app.post("/api/preflight")
def preflight(req: PreflightRequest):
    """Perkiraan jumlah data yang akan ditarik, sebelum scraping dimulai.

    Daftar yang sudah ada di cache dihitung 0 karena tidak perlu ditarik.
    Hanya memanggil info profil (1 request per akun, cache 24 jam).
    """
    if req.mode not in matcher.MODES:
        raise HTTPException(400, f"Mode harus salah satu dari {matcher.MODES}")
    needed = matcher.REQUIRED[req.mode]
    accounts, errors = [], []
    for raw in dict.fromkeys(req.usernames):
        try:
            u = scraper.normalize_username(raw)
            kinds = {}
            for kind in needed:
                if not req.force_refresh and scraper.is_cached(u, kind, req.max_amount):
                    kinds[kind] = {"count": None, "fetch": 0, "cached": True}
            todo = [k for k in needed if k not in kinds]
            if todo:
                prof = scraper.get_profile(u)
                for kind in todo:
                    count = prof["follower_count"] if kind == "followers" else prof["following_count"]
                    count = int(count or 0)
                    fetch = count if req.max_amount == 0 else min(count, req.max_amount)
                    kinds[kind] = {"count": count, "fetch": fetch, "cached": False}
            accounts.append({
                "username": u,
                "kinds": kinds,
                "fetch": max((k["fetch"] for k in kinds.values()), default=0),
            })
        except scraper.ScrapeError as e:
            errors.append({"username": raw, "reason": str(e)})
    largest = max((a["fetch"] for a in accounts), default=0)
    return {
        "accounts": accounts,
        "errors": errors,
        "largest_fetch": largest,
        "threshold": LARGE_FETCH,
        "large": largest > LARGE_FETCH,
    }


@app.post("/api/check-mutual-stream")
def check_mutual_stream(req: CheckRequest):
    """Sama seperti /api/check-mutual, tapi mengirim progres via Server-Sent Events.

    Event: {"type": "progress", pct, ceil, message, ...}
           {"type": "result", data: <respons sama seperti /api/check-mutual>}
           {"type": "error", detail}
    """
    _validate(req)
    q: "queue.Queue[Optional[dict]]" = queue.Queue()

    def worker():
        try:
            result = _process(req, progress=q.put)
            q.put({"type": "result", "data": result})
        except Exception as e:
            q.put({"type": "error", "detail": f"Error server: {e}"})
        finally:
            q.put(None)

    threading.Thread(target=worker, daemon=True).start()

    def stream():
        yield ": connected\n\n"
        while True:
            try:
                ev = q.get(timeout=15)
            except queue.Empty:
                yield ": ping\n\n"  # jaga koneksi tetap hidup saat scraping lama
                continue
            if ev is None:
                break
            yield f"data: {json.dumps(ev, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# Harus paling akhir agar tidak menimpa /api
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
