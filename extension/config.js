// Konstanta bersama. Di MV3 service worker di-load lewat importScripts.
// popup.js memuatnya lewat <script src>.
const MUTUAL_CONFIG = {
  WEB_APP_URL: "https://mutual-byraxzell.vercel.app",
  IG_ORIGIN: "https://www.instagram.com",
  IG_APP_ID: "936619743392459",
  // Batas keras versi publik (tidak bisa dinaikkan dari web app).
  HARD_MAX_AMOUNT: 2500,
  PAGE_SIZE: 50,
  DELAY_MIN_MS: 1500,
  DELAY_MAX_MS: 3000,
};

// agar bisa dipakai di service worker (self) maupun popup (window)
if (typeof self !== "undefined") self.MUTUAL_CONFIG = MUTUAL_CONFIG;
