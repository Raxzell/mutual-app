# MUTU∩L Bridge (Chrome Extension)

Jembatan sesi lokal untuk versi publik MUTU∩L. Membaca daftar following/followers
Instagram lewat sesi login browser Anda sendiri — tidak ada password atau data
yang dikirim ke server mana pun.

## Extension ID (tetap)

```
iaehimboknielekgjpdicobmdbkmbkph
```

ID ini tetap sama di semua komputer karena `key` sudah dipasang di `manifest.json`.
Tempelkan ID ini ke `EXTENSION_ID` di `public-web/app.js` (Tahap 2).

## Pasang (Load Unpacked)

1. Buka `chrome://extensions`.
2. Aktifkan **Developer mode** (pojok kanan atas).
3. Klik **Load unpacked**, pilih folder `extension/` ini.
4. Login ke `instagram.com` di tab mana pun pada browser yang sama.
5. Klik ikon ekstensi: statusnya harus **"Terhubung ke Instagram"**.

## File

| File | Fungsi |
|---|---|
| `manifest.json` | Manifest V3, izin, `key` ID tetap, domain yang boleh menghubungi |
| `background.js` | Service worker: terima port dari web app, tarik data di tab IG |
| `config.js` | Konstanta bersama (URL, app id, batas, jeda) |
| `popup.html` / `popup.js` | Popup status login + tombol buka MUTU∩L |

## Catatan keamanan

- Hanya domain di `externally_connectable` yang boleh memanggil ekstensi.
- `localhost` / `127.0.0.1` ada untuk pengembangan; hapus untuk rilis publik.
- Hanya endpoint **baca**. Cookie/sesi tidak pernah dikirim balik ke web app.
- Batas 2.500 akun per daftar dan jeda 1,5–3 dtk dipaksa di `background.js`,
  bukan di web app (kode web bisa diubah pengguna lewat DevTools).

> `extension-key.pem` (kunci privat) ada di root proyek dan **tidak** ikut
> di-commit (`.gitignore`). Simpan baik-baik: itu yang menjaga Extension ID tetap.
