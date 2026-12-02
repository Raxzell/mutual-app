# MUTU∩L — Public Web (client-side)

Static web app. No Python, no server. It talks to the **MUTU∩L Bridge** Chrome extension (`../extension/`), which reads following/followers through the user's own Instagram login. Matching runs in the browser.

```
public-web/
├── index.html        UI (Apple-style, ID/EN)
├── app.js            UI logic, i18n, quota, ToS, CSV export
├── bridge.js         extension port, IndexedDB cache (6 h), daily quota
├── matcher.js        set operations (port of backend/matcher.py)
├── bookmarklet/src.js  bookmark source (built into bookmarklet.js)
├── bookmarklet.js    built bookmark (committed)
├── styles.css        built Tailwind (committed)
├── src/input.css     Tailwind entry
├── tailwind.config.js
├── theme-init.js     sets theme/lang before render
├── privacy.html      Privacy Policy (ID/EN)
├── mutual-bridge.zip extension package for beta users
├── vercel.json       security headers (CSP)
├── scripts/serve.js  local static server
└── package.json
```

## Run locally

```
cd public-web
npm install
npm run build        # builds styles.css
npm run serve        # http://127.0.0.1:5173
```

`http://127.0.0.1` is allowed by the extension's `externally_connectable`, so the bridge works locally.
Edit `index.html` / `app.js`, then run `npm run build` again if you add new Tailwind classes (`npm run watch` does it live).

## Deploy to Vercel (`mutual-byraxzell.vercel.app`)

1. Push the repo to GitHub.
2. Vercel → **Add New Project** → import the repo.
3. **Root Directory:** `public-web`.
4. **Framework Preset:** Other. **Build Command:** empty (`styles.css` is already committed). **Output Directory:** `.` (default).
5. Deploy, then set the project name/domain to `mutual-byraxzell` so the URL is exactly `https://mutual-byraxzell.vercel.app`.

> The domain must match `externally_connectable` in `extension/manifest.json` exactly. If you use another domain, change it there, rebuild the zip, and ship the new extension.

If you prefer to build on Vercel: Build Command `npm run build`, Install Command `npm install`.

CLI alternative: `cd public-web && npx vercel --prod`.

## Distribute the extension (beta)

The extension ID is fixed (`iaehimboknielekgjpdicobmdbkmbkph`, from the `key` in `manifest.json`), so the web app finds it on every computer.

**Option A — zip + Load unpacked (beta, free)**

1. Rebuild the zip after any change in `extension/`:
   ```
   Compress-Archive -Path ..\extension\* -DestinationPath mutual-bridge.zip -Force
   ```
   (do not include `extension-key.pem`; it lives outside `extension/`).
2. Users download it from the app's install guide (**Panduan Pasang**), extract it, then: `chrome://extensions` → Developer mode → **Load unpacked** → pick the folder.
3. Tell them to log in to instagram.com in the same browser, then press **Cek Ulang** / **Check Again**.

**Option B — Chrome Web Store (one-click install, $5 one-time)**

- Upload the zip in the developer dashboard. Keep the same `key`/ID by uploading the first package from this folder; the Store assigns its own ID, so after publishing update `EXTENSION_ID` in `app.js` and the manifest `externally_connectable` accordingly.
- Required: the Privacy Policy URL (`https://mutual-byraxzell.vercel.app/privacy`), a clear single purpose, and justification for `cookies`, `scripting`, `tabs`.
- Do not use "Instagram" or its logo in the extension name. Review can take days and extensions that read Instagram data may be rejected, so use Option A for beta.

## Bookmark mode (no extension)

For phones, or laptops without the extension. The bookmark runs inside the user's instagram.com tab, reads the lists with the same delays and cap, and sends them back to the page with `postMessage` (clipboard copy and paste as a fallback).

- Source: `bookmarklet/src.js`. Edit this file only.
- `npm run build` minifies it with terser into `bookmarklet.js` (`self.MUTUL_BOOKMARKLET`).
- Allowed return origins are listed in `SITES` at the top of the source. Add your domain there if it changes.
- Users name the bookmark `mutual`, then type `mutual` in the address bar of the Instagram tab to run it.

## Public-version guardrails

| Guardrail | Where | Note |
|---|---|---|
| ToS modal (`tos_accepted_v1`) | `app.js` | checkbox unlocks the start button |
| 5 searches / 24 h | `bridge.js` (localStorage) | polite reminder; clearing storage bypasses it |
| Max 2,500 accounts per list | `app.js` **and** extension | the extension enforces it; DevTools cannot raise it |
| 1.5–3 s delay per page | extension | forced in the extension |
| 6 h result cache | `bridge.js` (IndexedDB) | cached searches do not use quota |

## Notes

- Fonts and scripts load only from this origin (see CSP in `vercel.json`). Profile pictures load from Instagram's CDN.
- Only Chromium desktop browsers (Chrome, Edge, Brave) support the extension port.
- Instagram's internal endpoints can change without notice.
- Disclaimer: not affiliated with Instagram/Meta. Users bear all risk for the account they use.
