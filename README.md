# MUTU∩L

**ID** · Web app lokal untuk mencari irisan (*mutual*) dari 2 sampai 5 akun Instagram.
**EN** · A local web app that finds the intersection (*mutuals*) of 2 to 5 Instagram accounts.

Backend: Python + FastAPI + [instagrapi](https://github.com/subzeroid/instagrapi).
Frontend: HTML + Tailwind (CDN) + vanilla JavaScript, styled after Apple's Human Interface Guidelines.

> ⚠️ **Disclaimer** — see the [bottom of this page](#disclaimer).

---

## Fitur / Features

| | Indonesia | English |
|---|---|---|
| ∩ | 5 mode: Following, Followers, Mutual, Exclusive, Custom | 5 modes: Following, Followers, Mutual, Exclusive, Custom |
| ⚙ | Mode Custom: aturan arah relasi per target (mis. di-follow A, tapi follow B) | Custom mode: per-target follow direction (e.g. followed by A, but follows B) |
| ≥ | Threshold N-of-M (`min_overlap`) | N-of-M threshold (`min_overlap`) |
| ✓ | Filter: sembunyikan akun verified, batas followers | Filters: hide verified accounts, max followers |
| 💧 | Diagram Venn dengan progres air dari server (SSE) | Venn diagram with live liquid progress from the server (SSE) |
| ⏱ | Cache lokal 24 jam per akun | 24-hour local cache per account |
| 🛡 | Jeda acak 2–4 detik, batas data per akun, konfirmasi jika > 2.500 | Random 2–4 s delay, per-account data limit, confirmation above 2,500 |
| 🔒 | Deteksi akun private yang jelas | Clear private-account detection |
| 🌗 | Tema terang / gelap, bahasa ID / EN, riwayat pencarian | Light / dark theme, ID / EN language, search history |

---

## Struktur Folder / Project Structure

```
mutual-app/
├── backend/
│   ├── __init__.py
│   ├── main.py          # FastAPI: API + menyajikan frontend / serves the frontend
│   ├── scraper.py       # instagrapi: login, cache, guardrails
│   ├── matcher.py       # operasi himpunan / set operations
│   └── session.json     # dibuat otomatis / auto-generated (git-ignored)
├── cache/               # cache JSON 24 jam / 24 h JSON cache (git-ignored)
├── frontend/
│   ├── index.html
│   └── app.js
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

---

## Instalasi Lokal / Local Setup

Butuh / Requires: **Python 3.10+**.

```bash
git clone <repo-url> mutual-app
cd mutual-app

python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt

# Windows: copy .env.example .env
cp .env.example .env
```

Isi `.env` / Fill in `.env`:

| Variabel / Variable | Keterangan / Description |
|---|---|
| `IG_SESSIONID` | **Disarankan.** Nilai cookie `sessionid` dari browser yang login ke akun tumbal (DevTools → Application → Cookies → instagram.com). / **Recommended.** The `sessionid` cookie from a browser logged in to your secondary account. |
| `IG_USERNAME`, `IG_PASSWORD` | Cadangan jika sessionid kosong atau kedaluwarsa. / Fallback if the sessionid is empty or expired. |

Jalankan / Run:

```bash
uvicorn backend.main:app --reload
```

Buka / Open: <http://127.0.0.1:8000>

---

## API

| Method | Path | Fungsi / Purpose |
|---|---|---|
| `POST` | `/api/check-mutual` | Hitung irisan, balasan JSON biasa / Compute intersection, plain JSON |
| `POST` | `/api/check-mutual-stream` | Sama, dengan progres Server-Sent Events / Same, with SSE progress |
| `POST` | `/api/preflight` | Perkiraan jumlah data sebelum scraping / Estimate fetch size before scraping |

Contoh body / Example body:

```json
{
  "usernames": ["akun_a", "akun_b"],
  "mode": "custom",
  "min_overlap": 2,
  "exclude_verified": false,
  "max_followers": null,
  "force_refresh": false,
  "max_amount": 1500,
  "custom_rule": "two_way",
  "custom_rules": { "akun_a": "following", "akun_b": "followers" }
}
```

- `mode`: `same_following` · `same_followers` · `true_mutual` · `exclusive` · `custom`
- `custom_rule` / `custom_rules`: `two_way` · `one_way_outgoing` · `one_way_incoming` · `any_connection` · `following` · `followers`
- `max_amount`: `0` = full scrape (tanpa batas / no limit), default `1500`

---

## Disclaimer

**ID** · Alat ini dibuat untuk penggunaan pribadi yang wajar dan edukasi. Alat ini memakai API Instagram tidak resmi, yang dapat melanggar Ketentuan Layanan Instagram. Akun yang dipakai bisa terkena pembatasan, verifikasi (checkpoint), atau pemblokiran. **Gunakan akun tumbal, bukan akun utama.** Hormati privasi orang lain dan jangan gunakan untuk spam, pelecehan, atau pengumpulan data massal. Pengguna bertanggung jawab penuh atas segala risiko dan akibat penggunaan alat ini.

**EN** · This tool is for fair personal and educational use only. It relies on an unofficial Instagram API, which may violate Instagram's Terms of Service. The account you use may be rate-limited, challenged (checkpoint), or banned. **Use a secondary account, never your main one.** Respect other people's privacy and do not use it for spam, harassment, or mass data collection. You are fully responsible for any risk and consequence of using this tool.
