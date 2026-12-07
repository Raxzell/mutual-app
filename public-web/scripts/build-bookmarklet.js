// Bangun bookmarklet/src.js -> bookmarklet.js (berisi URL "javascript:..." siap pakai).
// Jalankan: npm run build:bm   (ikut otomatis di npm run build)
const fs = require("fs");
const path = require("path");
const { minify } = require("terser");

(async () => {
  const root = path.resolve(__dirname, "..");
  const src = fs.readFileSync(path.join(root, "bookmarklet", "src.js"), "utf8");
  const out = await minify(src, { compress: { passes: 2 }, mangle: true, format: { comments: false } });
  // Kode sesingkat mungkin: hanya karakter yang wajib di-escape (%, #, baris baru, non-ASCII).
  // encodeURIComponent penuh membuat URL ~45% lebih panjang, dan kolom bookmark di HP bisa memotongnya.
  // Chrome Android menampilkan/menyimpan "javascript:!function" tanpa "!" -> error sintaks.
  // "void function(){}()" aman tanpa tanda seru.
  const code = out.code.replace(/^!function/, "void function");
  const url = "javascript:" + code.replace(/[%#\r\n]|[^\x00-\x7F]/gu, (c) => encodeURIComponent(c));
  const file = "// File hasil build. Jangan diedit; ubah bookmarklet/src.js lalu npm run build.\n"
    + "self.MUTUL_BOOKMARKLET = " + JSON.stringify(url) + ";\n";
  fs.writeFileSync(path.join(root, "bookmarklet.js"), file);
  console.log(`bookmarklet.js: ${code.length} chars code, ${url.length} chars URL`);
})();
