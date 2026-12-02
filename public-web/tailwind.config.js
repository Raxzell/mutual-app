/** @type {import('tailwindcss').Config} */
module.exports = {
  // app.js menyusun class lewat string biasa, jadi cukup dipindai sebagai teks
  content: ["./index.html", "./app.js", "./bridge.js", "./privacy.html"],
  corePlugins: { preflight: true },
  theme: { extend: {} },
};
