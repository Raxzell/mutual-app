<div align="center">

# MUTU∩L

**Find the accounts that sit in the intersection of 2 to 5 Instagram accounts.**

[Live app](https://mutual-byraxzell.vercel.app) · [Privacy Policy](https://mutual-byraxzell.vercel.app/privacy) · [Report an issue](https://github.com/Raxzell/mutual-app/issues)

</div>

---

## Overview

MUTU∩L compares the following and followers lists of several Instagram accounts and shows who they have in common. It ships in three parts that share the same matching logic and Apple-style interface.

| Part | Folder | Runs on | Who it is for |
|---|---|---|---|
| **Public web app** | [`public-web/`](public-web/) | Your browser only, no server | Everyone |
| **MUTU∩L Bridge** extension | [`extension/`](extension/) | Chrome, Edge, Brave (desktop) | Public web app users on a laptop |
| **Local version** | [`backend/`](backend/), [`frontend/`](frontend/) | Python + FastAPI on your machine | Personal use, no daily quota |

The public app reads Instagram data through **your own logged-in browser session**, either with the extension or with a bookmark. No password and no account data ever leave your browser.

---

## Features

- **Five modes:** Following, Followers, Mutual (both ways), Exclusive (only the first account), and Custom.
- **Custom rules** per target, for example "followed by A, but follows B".
- **N-of-M threshold** (`min_overlap`): keep accounts that appear in at least N of M targets.
- **Filters:** hide verified accounts.
- **Live progress** shown as liquid rising inside a Venn diagram.
- **Results:** instant search, copy all usernames, export to CSV.
- **Light and dark themes**, English and Indonesian, search history.
- **Safety guardrails:** random delays between pages, a per-list cap, and clear private-account detection.

---

## How the public version works

```
                    with extension (laptop)
  MUTU∩L web app ──► MUTU∩L Bridge ──► instagram.com tab ──┐
        ▲                                                  │
        │           without extension (phone or laptop)    │
        ├──────────► "mutual" bookmark in instagram.com ───┤
        │                                                  │
        └──────────── lists sent back to the page ◄────────┘
                      matching runs in the browser
```

1. The page asks the extension (or the bookmark) to read the lists.
2. The requests run inside an instagram.com tab, with the session that is already logged in.
3. The lists come back to the page, and `matcher.js` computes the result locally.

### Public version limits

| Guardrail | Value | Enforced by |
|---|---|---|
| Searches per day | 5 per browser | Web app (a reminder, not a lock) |
| Accounts per list | 2,500 max | Extension and bookmark |
| Delay between pages | 1.5 to 3 s | Extension and bookmark |
| Result cache | 6 hours (IndexedDB) | Web app; cached searches use no quota |

---

## Getting started

### Use the public app

1. Open [mutual-byraxzell.vercel.app](https://mutual-byraxzell.vercel.app) and accept the terms.
2. Pick one way to connect:

| | Extension (laptop) | Bookmark (phone or laptop) |
|---|---|---|
| Setup | Download the zip from the **?** guide, then **Load unpacked** in `chrome://extensions` | Tap **Use Without Extension (Bookmark)** and follow the steps |
| Browsers | Chrome, Edge, Brave on desktop | Chrome on Android, Safari on iPhone, desktop browsers |
| Each search | Fully automatic | Tap the `mutual` bookmark in the Instagram tab |

3. Log in to instagram.com in the same browser.
4. Enter 2 to 5 usernames, choose a mode, and press **Find Intersection**.

### Run the public app locally

Requires Node.js 18 or newer.

```bash
cd public-web
npm install
npm run build     # builds styles.css and bookmarklet.js
npm run serve     # http://127.0.0.1:5173
```

Deployment notes for Vercel are in [`public-web/README.md`](public-web/README.md).

### Run the local version

Requires Python 3.10 or newer.

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
source .venv/bin/activate       # macOS / Linux

pip install -r requirements.txt
cp .env.example .env            # Windows: copy .env.example .env
uvicorn backend.main:app --reload
```

Open <http://127.0.0.1:8000>.

| Variable | Description |
|---|---|
| `IG_SESSIONID` | **Recommended.** The `sessionid` cookie from a browser logged in to a secondary account (DevTools, Application, Cookies, instagram.com). |
| `IG_USERNAME`, `IG_PASSWORD` | Fallback when the session ID is empty or expired. |

---

## Project structure

```
mutual-app/
├── public-web/              Static public web app (Vercel)
│   ├── index.html           Interface
│   ├── app.js               UI logic, i18n, quota, terms, CSV export
│   ├── bridge.js            Extension port, IndexedDB cache, daily quota
│   ├── matcher.js           Set operations (port of backend/matcher.py)
│   ├── bookmarklet/src.js   Bookmark source, built into bookmarklet.js
│   ├── privacy.html         Privacy Policy
│   └── vercel.json          Build output and security headers
├── extension/               MUTU∩L Bridge, Chrome Manifest V3
│   ├── manifest.json
│   ├── background.js        Reads lists inside the instagram.com tab
│   └── popup.html / popup.js
├── backend/                 Local version: FastAPI + instagrapi
│   ├── main.py              API and static file server
│   ├── scraper.py           Login, 24 h cache, guardrails
│   └── matcher.py           Set operations
├── frontend/                Local version interface
├── requirements.txt
└── .env.example
```

---

## Local API

Only the local version has a server.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/check-mutual` | Compute the intersection, plain JSON response |
| `POST` | `/api/check-mutual-stream` | Same, with Server-Sent Events progress |
| `POST` | `/api/preflight` | Estimate the fetch size before scraping |

<details>
<summary>Example request body</summary>

```json
{
  "usernames": ["account_a", "account_b"],
  "mode": "custom",
  "min_overlap": 2,
  "exclude_verified": false,
  "max_followers": null,
  "force_refresh": false,
  "max_amount": 1500,
  "custom_rule": "two_way",
  "custom_rules": { "account_a": "following", "account_b": "followers" }
}
```

| Field | Values |
|---|---|
| `mode` | `same_following`, `same_followers`, `true_mutual`, `exclusive`, `custom` |
| `custom_rule`, `custom_rules` | `two_way`, `one_way_outgoing`, `one_way_incoming`, `any_connection`, `following`, `followers` |
| `max_amount` | `0` for no limit; default `1500` |

</details>

---

## Privacy

- The public app has no backend and no database. Everything runs in your browser.
- Your Instagram password is never requested, read, or stored.
- Cached lists stay in your browser's IndexedDB for 6 hours and can be cleared from Settings.
- No analytics, ads, or third-party scripts.

Full details: [Privacy Policy](https://mutual-byraxzell.vercel.app/privacy).

---

## Disclaimer

MUTU∩L is an independent tool and is not affiliated with, endorsed by, or connected to Instagram or Meta. It uses unofficial Instagram endpoints, which may break at any time and may conflict with Instagram's Terms of Service.

Accounts that make too many requests can be rate-limited, asked for verification, or suspended. Stay within the daily limit, and for the local version use a secondary account, never your main one. Respect other people's privacy and do not use this tool for spam, harassment, or mass data collection.

You are fully responsible for any risk or consequence of using this tool.
