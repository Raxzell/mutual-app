// Pasang tema & bahasa sebelum render agar tidak berkedip (file terpisah demi CSP tanpa inline script)
(function () {
  try {
    var t = localStorage.getItem("mutual-theme");
    if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
    var l = localStorage.getItem("mutual-lang");
    if (l === "id" || l === "en") document.documentElement.lang = l;
  } catch (e) {}
})();
