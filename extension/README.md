# MUTU∩L Bridge

A Chrome extension (Manifest V3) that lets the [MUTU∩L web app](https://mutual-byraxzell.vercel.app) read Instagram following and followers lists through your own logged-in browser session. No password or account data is sent to any server.

## Extension ID

```
iaehimboknielekgjpdicobmdbkmbkph
```

The ID is the same on every computer because `manifest.json` contains a fixed `key`. The web app uses it as `EXTENSION_ID` in `public-web/app.js`.

## Install (Load unpacked)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this `extension/` folder.
4. Log in to `instagram.com` in the same browser.
5. Click the extension icon. It should say **Connected to Instagram**.

After editing any file here, click the reload button on the extension card, and rebuild the zip for users:

```powershell
Compress-Archive -Path extension\* -DestinationPath public-web\mutual-bridge.zip -Force
```

## Files

| File | Purpose |
|---|---|
| `manifest.json` | Permissions, fixed `key`, and the sites allowed to connect |
| `background.js` | Service worker. Accepts a port from the web app and reads lists inside an instagram.com tab |
| `config.js` | Shared constants: URLs, app ID, limits, delays |
| `popup.html`, `popup.js` | Login status and an **Open MUTU∩L** button |

## Messages

The web app opens a port with `chrome.runtime.connect(EXTENSION_ID, { name: "mutul-bridge" })`.

| Message | Reply |
|---|---|
| `PING` | `PONG` with `installed` and `loggedIn` |
| `FETCH_USER_DATA` `{ username, dataType, maxAmount }` | `PROGRESS` events, then `RESULT` or `ERROR` |
| `CANCEL` | Stops the running request |

Error codes: `PRIVATE_ACCOUNT`, `NOT_FOUND`, `NOT_LOGGED_IN`, `RATE_LIMITED`, `CHECKPOINT`, `INVALID_USERNAME`, `NO_TAB`.

## Security notes

- Only the sites listed in `externally_connectable` can talk to the extension.
- `localhost` and `127.0.0.1` are there for development. Remove them for a store release.
- Only read requests are made. Cookies and tokens are never sent back to the web app.
- The 2,500-per-list cap and the 1.5 to 3 s delay are enforced here, so they cannot be changed from the page.
- If no instagram.com tab is open, the extension opens one in the background and closes it when done.

The private key `extension-key.pem` lives in the project root and is git-ignored. Keep it safe: it is what keeps the extension ID stable.
