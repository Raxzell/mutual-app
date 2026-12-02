// Popup MUTU∩L Bridge: tampilkan status login Instagram + tombol buka web app.
const CFG = MUTUAL_CONFIG;

function getCookie(name) {
  return new Promise((resolve) => {
    chrome.cookies.get({ url: CFG.IG_ORIGIN, name }, (c) => resolve(c && c.value ? c.value : null));
  });
}

async function refresh() {
  const [sid, uid] = await Promise.all([getCookie("sessionid"), getCookie("ds_user_id")]);
  const loggedIn = Boolean(sid && uid);
  const dot = document.getElementById("dot");
  const main = document.getElementById("statusMain");
  const sub = document.getElementById("statusSub");
  const link = document.getElementById("igLink");

  dot.className = "dot " + (loggedIn ? "on" : "off");
  if (loggedIn) {
    main.textContent = "Terhubung ke Instagram";
    sub.textContent = "Sesi aktif terdeteksi di browser ini";
    link.style.display = "none";
  } else {
    main.textContent = "Belum Login di Instagram.com";
    sub.textContent = "Login dulu agar MUTU∩L bisa membaca data";
    link.style.display = "block";
  }
}

document.getElementById("openBtn").addEventListener("click", () => {
  chrome.tabs.create({ url: CFG.WEB_APP_URL });
  window.close();
});

document.getElementById("igLink").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: CFG.IG_ORIGIN + "/" });
  window.close();
});

refresh();
