// MUTU∩L versi publik (vanilla JS, 100% di sisi klien, gaya Apple HIG, bilingual ID/EN)
// Data ditarik lewat Chrome Extension "MUTU∩L Bridge", dicocokkan di browser (matcher.js).
const $ = (id) => document.getElementById(id);

// ID ekstensi tetap (dari `key` di extension/manifest.json). Sama di semua komputer.
const EXTENSION_ID = "iaehimboknielekgjpdicobmdbkmbkph";

const MIN_ACC = 2;
const MAX_ACC = 5;
const HISTORY_KEY = "mutual-history";
const HISTORY_MAX = 8;
const LIMIT_KEY = "mutual-limit";
const DEFAULT_LIMIT = 1500;
const LIMIT_MIN = 100;
const LIMIT_MAX = 2500; // batas keras versi publik (juga dipaksa di dalam ekstensi)
const DAILY_QUOTA = 5;
const TOS_KEY = "tos_accepted_v1";
const bridge = MutualBridge.create({ extensionId: EXTENSION_ID, dailyQuota: DAILY_QUOTA });

// =====================================================================
// i18n
// =====================================================================
const I18N = {
  id: {
    themeToLight: "Pakai tema terang",
    themeToDark: "Pakai tema gelap",
    settings: "Pengaturan",
    settingsActive: "Pengaturan (ada filter aktif)",
    heroTitle1: "Temukan koneksi",
    heroTitle2: "di antara mereka.",
    heroSubA: "Masukkan 2 sampai 5 akun. ",
    heroSubB: " mencari siapa yang ada di irisan mereka.",
    accounts: "Akun",
    countOf: "{n} dari {max}",
    phEmpty: "Ketik username, lalu Enter",
    phMore: "Tambah akun",
    phFull: "Maksimal 5 akun",
    chipHint: "Tekan Enter atau koma untuk menambah. Link Instagram juga bisa ditempel.",
    errMax: "Maksimal 5 akun.",
    errInvalid: "\"{u}\" bukan username yang valid.",
    errDup: "@{u} sudah ada.",
    removeAria: "Hapus @{u}",
    privateChip: "Akun private",
    mode: "Mode",
    modeAria: "Mode operasi",
    modes: {
      same_following: { label: "Following", desc: "Akun yang sama-sama mereka follow." },
      same_followers: { label: "Followers", desc: "Akun yang sama-sama follow mereka." },
      true_mutual: { label: "Mutual", desc: "Akun yang saling follow dengan mereka semua." },
      exclusive: { label: "Exclusive", desc: "Akun yang di-follow akun pertama saja, bukan yang lain." },
      custom: { label: "Custom", desc: "Atur sendiri arah relasi dengan tiap target." },
    },
    customRuleLabel: "Syarat Koneksi dengan Target",
    rules: {
      two_way: { label: "Mutual Penuh (2 Arah)", sub: "Target follow C, dan C followback." },
      one_way_outgoing: { label: "Hanya Target Follow (Tanpa Followback)", sub: "Target follow C, tapi C tidak follow balik." },
      one_way_incoming: { label: "Hanya Difollow Target (Target Tidak Followback)", sub: "C follow Target, tapi Target tidak follow balik." },
      any_connection: { label: "Semua Koneksi (Following / Followers)", sub: "C ada di following atau followers Target." },
    },
    perAccount: "Atur per akun",
    perAccountSub: "Contoh: di-follow A, tapi follow B",
    ruleAria: "Aturan untuk @{u}",
    addFirst: "Tambahkan akun dulu.",
    perRules: {
      following: { label: "Di-follow akun ini", phrase: "di-follow {t}" },
      followers: { label: "Follow akun ini", phrase: "follow {t}" },
      two_way: { label: "Saling follow", phrase: "saling follow dengan {t}" },
      one_way_outgoing: { label: "Di-follow, tanpa followback", phrase: "di-follow {t} tanpa followback" },
      one_way_incoming: { label: "Follow, tak di-followback", phrase: "follow {t} tapi tidak di-followback" },
      any_connection: { label: "Koneksi apa saja", phrase: "terhubung dengan {t}" },
    },
    summaryNeed2: "Masukkan minimal 2 akun untuk melihat ringkasan aturan.",
    summary: "Cari akun yang {parts}.",
    summaryJoin: ", dan ",
    run: "Hitung Irisan",
    running: "Menarik data dengan jeda aman…",
    errNeed2: "Isi minimal 2 username yang berbeda.",
    errPrefix: "Error: ",
    errStreamCut: "Koneksi terputus sebelum hasil diterima.",
    vennTitle: "Diagram irisan akun",
    emptyIdle: "Irisan akan muncul di sini.",
    emptyOne: "@{u} dan siapa lagi?",
    what: { data: "data", followers: "followers", following: "following" },
    prog: {
      prepare: "Menyiapkan…",
      start: "Mengambil {what} {label}…",
      login: "Masuk ke Instagram… {label}",
      resolve: "Memeriksa akun {label}…",
      fetch: "Menarik {what} {label}…",
      doneCache: "Dari cache: {what} {label}",
      doneLive: "Selesai: {what} {label}",
      match: "Menghitung irisan…",
      complete: "Selesai.",
      partial: "Selesai dengan kendala.",
    },
    connected: "Akun Terhubung",
    seconds: "{s} detik",
    search: "Cari",
    copyAll: "Salin Semua",
    copied: "Tersalin ({n})",
    copyFail: "Gagal menyalin",
    view: "Lihat",
    viewAria: "Lihat @{u} di Instagram",
    verified: "Terverifikasi",
    noMatch: "Tidak ada hasil untuk pencarian ini.",
    noResult: "Tidak ada akun di irisan ini.",
    srcCache: "Cache",
    srcLive: "Live",
    rel: {
      mutual: "Saling Follow dengan {t}",
      outgoing: "Di-follow {t} (Tanpa Followback)",
      incoming: "Follow {t} (Tidak Di-followback)",
      following: "Di-follow {t}",
      followers: "Follow {t}",
    },
    connectedVia: "Terhubung via {t}",
    followersCount: "{n} pengikut",
    privateBanner: "@{u} bersifat Private. Daftar followers/following-nya tidak dapat diakses sehingga irisan penuh tidak bisa dihitung.",
    notFound: "@{u} tidak ditemukan.",
    failed: "@{u} gagal ditarik. {r}",
    truncated: "Data dibatasi hingga {n} akun teratas untuk {t}. Hasil irisan bisa belum lengkap.",
    maxAmount: "Batas Data per Akun",
    limitHint: "Default 1.500. Maksimal 2.500 di versi publik.",
    exportCsv: "Ekspor CSV",
    csvDone: "Terunduh",
    quotaLabel: "Kuota Hari Ini: {n} / {max}",
    quotaReset: "Reset dalam {t}",
    quotaFull: "Kuota habis. Reset dalam {t}.",
    quotaNote: "Pencarian dari cache tidak memotong kuota.",
    durH: "{h} jam {m} mnt",
    durM: "{m} mnt",
    cacheLocal: "Cache Lokal (6 Jam)",
    cacheLocalSub: "Data followers/following di browser ini",
    cacheClear: "Hapus",
    cacheCleared: "Terhapus",
    sbNoExtTitle: "Ekstensi MUTU∩L Bridge belum terpasang",
    sbNoExtSub: "Dibutuhkan untuk membaca daftar akun lewat sesi Instagram kamu.",
    sbNoLoginTitle: "Kamu belum login di instagram.com",
    sbNoLoginSub: "Login dulu di tab Instagram, lalu cek ulang.",
    sbOkTitle: "Terhubung ke Instagram",
    sbGuide: "Lihat Cara Pasang",
    sbBm: "Pakai Tanpa Ekstensi (Bookmark)",
    bmTitle: "Tanpa Ekstensi (Bookmark)",
    bmSub: "Tanpa ekstensi. Bisa di Chrome Android dan Safari iPhone.",
    bmB1: "Pasang Bookmark",
    bmS1: "Pasang bookmark mutual.",
    bmLaptop: "Laptop",
    bmPhone: "HP",
    bmLapHow: "Seret tombol di bawah ke bookmark bar.",
    bmLapBar: "Bar tidak terlihat? Tekan Ctrl+Shift+B.",
    bmPh1: "1. Ketuk Salin Kode di bawah.",
    bmPh2: "2. Simpan halaman ini sebagai bookmark.",
    bmPh3: "3. Edit bookmark itu. Nama: mutual. URL: tempel kodenya.",
    bmCopy: "Salin Kode",
    bmCopied: "Kode tersalin",
    bmS2: "Pastikan kamu sudah login Instagram di browser yang sama.",
    bmB2: "Cara Pakai",
    bmU1: "Isi 2 sampai 5 akun dan pilih mode di halaman ini, lalu ketuk:",
    bmOpenIg: "Buka Instagram & Tarik Data",
    bmAndroid: "Username tersalin ({u}). Buka tab baru, KETIK www.instagram.com di kolom alamat (jangan lewat link, nanti terbuka di aplikasi). Jalankan bookmark, tempel username, lalu ketuk Mulai.",
    bmU2: "Di tab Instagram, ketuk kolom alamat dan ketik mutual. Jangan tekan Enter. Ketuk saran berikon bintang (bookmark). Di iPhone: buka menu Bookmark, lalu ketuk mutual.",
    bmU3: "Hasil muncul sendiri di tab ini. Kalau tidak, ketuk Salin data di Instagram, lalu:",
    bmPaste: "Tempel Data",
    bmPastePrompt: "Tempel data dari Instagram di sini:",
    bmPasteBad: "Data tidak dikenali. Salin ulang dari tab Instagram.",
    bmNote: "Jeda aman dan batas 2.500 akun tetap berlaku. Satu tarikan memakai satu kuota.",
    guideOpen: "Buka panduan",
    guideSub: "Siap dalam 3 menit. Persiapan cukup sekali.",
    guideB1: "Persiapan Awal",
    guideB1Tag: "Sekali saja",
    guideS1: "Unduh dan ekstrak mutual-bridge.zip ke sebuah folder.",
    guideS2a: "Buka ",
    guideS2b: ", nyalakan ",
    guideS2c: ", klik ",
    guideS2d: ", lalu pilih folder ekstensi tadi.",
    guideS3a: "Login ke akun Instagram kamu di ",
    guideS3b: " pada browser yang sama.",
    guideB2: "Cara Mencari Irisan",
    guideU1: "Ketik 2 sampai 5 username target. Pisahkan dengan Enter atau koma.",
    guideU2: "Pilih mode hubungan:",
    guideU3a: "Tekan ",
    guideU3b: ", lalu pantau air di diagram Venn sampai daftar hasil muncul.",
    guideTips: "Tips",
    guideT1: "Maksimal 2.500 akun per daftar, demi keamanan akunmu.",
    guideT2: "Akun private yang belum kamu follow tidak bisa ditarik.",
    guideT3: "Pencarian ulang dalam 6 jam memakai cache dan tidak memotong kuota harian.",
    sbOpenIg: "Buka Instagram",
    sbRecheck: "Cek Ulang",
    sbChecking: "Memeriksa ekstensi…",
    guideTitle: "Pasang Ekstensi",
    guideDownload: "Unduh Ekstensi (.zip)",
    guideClose: "Tutup",
    guideNote: "Ekstensi hanya untuk Chrome / Edge / Brave di laptop. Di HP, pakai tanpa ekstensi (bookmark).",
    tosTitle: "Sebelum Mulai",
    tosSub: "Tiga hal singkat yang perlu kamu tahu.",
    tos1t: "Alat Bantu Pihak Ketiga",
    tos1d: "MUTU∩L bukan produk Instagram/Meta dan tidak berafiliasi dengan mereka.",
    tos2t: "Privasi & Sesi Lokal",
    tos2d: "Semua diproses di browser kamu lewat sesi login milikmu sendiri. Tidak ada password atau data akun yang dikirim atau disimpan di server.",
    tos3t: "Penggunaan Wajar & Risiko",
    tos3d: "Patuhi batas harian. Pengembang tidak bertanggung jawab atas pembatasan (rate-limit) atau penangguhan akun akibat penggunaan berlebihan.",
    tosCheck: "Saya paham dan setuju untuk menanggung risiko penggunaan secara mandiri.",
    tosStart: "Mulai Gunakan MUTU∩L",
    tosPrivacy: "Kebijakan Privasi",
    errCodes: {
      rate_limited: "Instagram membatasi permintaan sementara. Coba lagi nanti.",
      checkpoint: "Instagram meminta verifikasi (checkpoint) pada akunmu. Buka instagram.com dulu.",
      not_logged_in: "Kamu belum login di instagram.com.",
      invalid: "Username tidak valid.",
      no_tab: "Tidak bisa membuka tab Instagram.",
      error: "Terjadi kesalahan saat menarik data.",
    },
    errNoExt: "Ekstensi belum terpasang.",
    errNoLogin: "Belum login di instagram.com.",
    errQuota: "Kuota harian habis. Coba lagi setelah reset.",
    errBridgeLost: "Koneksi ke ekstensi terputus.",
    notEnough: "Kurang dari 2 akun berhasil ditarik, irisan tidak bisa dihitung.",
    language: "Bahasa",
    minOverlap: "Min. Overlap",
    overlapAll: "Muncul di semua akun",
    overlapMin: "Muncul minimal di {n} akun",
    overlapExclusive: "Tidak dipakai di mode Exclusive",
    dec: "Kurangi",
    inc: "Tambah",
    hideVerified: "Sembunyikan Akun Verified",
    ignoreCache: "Abaikan Cache (Scrape Ulang)",
    ignoreCacheSub: "Ambil data baru dari Instagram",
    history: "Riwayat Pencarian",
    historyClear: "Hapus",
    historyEmpty: "Belum ada riwayat.",
    historyResults: "{n} hasil",
    historyLoad: "Muat ulang pencarian {t}",
    ago: { now: "baru saja", min: "{n} mnt lalu", hour: "{n} jam lalu", day: "{n} hari lalu" },
    and: "&",
  },
  en: {
    themeToLight: "Use light theme",
    themeToDark: "Use dark theme",
    settings: "Settings",
    settingsActive: "Settings (filters active)",
    heroTitle1: "Find the connections",
    heroTitle2: "between them.",
    heroSubA: "Enter 2 to 5 accounts. ",
    heroSubB: " finds who sits in their intersection.",
    accounts: "Accounts",
    countOf: "{n} of {max}",
    phEmpty: "Type a username, then Enter",
    phMore: "Add account",
    phFull: "5 accounts max",
    chipHint: "Press Enter or comma to add. You can also paste an Instagram link.",
    errMax: "5 accounts max.",
    errInvalid: "\"{u}\" is not a valid username.",
    errDup: "@{u} is already added.",
    removeAria: "Remove @{u}",
    privateChip: "Private account",
    mode: "Mode",
    modeAria: "Operation mode",
    modes: {
      same_following: { label: "Following", desc: "Accounts they all follow." },
      same_followers: { label: "Followers", desc: "Accounts that follow all of them." },
      true_mutual: { label: "Mutual", desc: "Accounts that mutually follow every one of them." },
      exclusive: { label: "Exclusive", desc: "Accounts followed only by the first account, not the others." },
      custom: { label: "Custom", desc: "Set the follow direction for each target yourself." },
    },
    customRuleLabel: "Connection Rule with Target",
    rules: {
      two_way: { label: "Full Mutual (2-Way)", sub: "Target follows C, and C follows back." },
      one_way_outgoing: { label: "Target Follows Only (No Followback)", sub: "Target follows C, but C does not follow back." },
      one_way_incoming: { label: "Follows Target Only (No Followback)", sub: "C follows Target, but Target does not follow back." },
      any_connection: { label: "Any Connection", sub: "C is in Target's following or followers." },
    },
    perAccount: "Set per account",
    perAccountSub: "e.g. followed by A, but follows B",
    ruleAria: "Rule for @{u}",
    addFirst: "Add accounts first.",
    perRules: {
      following: { label: "Followed by this account", phrase: "are followed by {t}" },
      followers: { label: "Follows this account", phrase: "follow {t}" },
      two_way: { label: "Mutual", phrase: "are mutual with {t}" },
      one_way_outgoing: { label: "Followed, no followback", phrase: "are followed by {t} without following back" },
      one_way_incoming: { label: "Follows, not followed back", phrase: "follow {t} but are not followed back" },
      any_connection: { label: "Any connection", phrase: "are connected to {t}" },
    },
    summaryNeed2: "Add at least 2 accounts to see the rule summary.",
    summary: "Find accounts that {parts}.",
    summaryJoin: ", and ",
    run: "Find Intersection",
    running: "Fetching data with safe delays…",
    errNeed2: "Enter at least 2 different usernames.",
    errPrefix: "Error: ",
    errStreamCut: "Connection dropped before the result arrived.",
    vennTitle: "Account intersection diagram",
    emptyIdle: "The intersection will appear here.",
    emptyOne: "@{u} and who else?",
    what: { data: "data", followers: "followers", following: "following" },
    prog: {
      prepare: "Preparing…",
      start: "Fetching {what} {label}…",
      login: "Signing in to Instagram… {label}",
      resolve: "Checking account {label}…",
      fetch: "Pulling {what} {label}…",
      doneCache: "From cache: {what} {label}",
      doneLive: "Done: {what} {label}",
      match: "Calculating intersection…",
      complete: "Done.",
      partial: "Finished with issues.",
    },
    connected: "Connected Accounts",
    seconds: "{s} sec",
    search: "Search",
    copyAll: "Copy All",
    copied: "Copied ({n})",
    copyFail: "Copy failed",
    view: "View",
    viewAria: "View @{u} on Instagram",
    verified: "Verified",
    noMatch: "No results for this search.",
    noResult: "No accounts in this intersection.",
    srcCache: "Cache",
    srcLive: "Live",
    rel: {
      mutual: "Mutual with {t}",
      outgoing: "Followed by {t} (No Followback)",
      incoming: "Follows {t} (Not Followed Back)",
      following: "Followed by {t}",
      followers: "Follows {t}",
    },
    connectedVia: "Connected via {t}",
    followersCount: "{n} followers",
    privateBanner: "@{u} is Private. Their followers/following list cannot be accessed, so a full intersection cannot be calculated.",
    notFound: "@{u} was not found.",
    failed: "Could not fetch @{u}. {r}",
    truncated: "Data was capped at the top {n} accounts for {t}. The intersection may be incomplete.",
    maxAmount: "Data Limit per Account",
    limitHint: "Default 1,500. Max 2,500 on the public version.",
    exportCsv: "Export CSV",
    csvDone: "Downloaded",
    quotaLabel: "Today's Quota: {n} / {max}",
    quotaReset: "Resets in {t}",
    quotaFull: "Quota used up. Resets in {t}.",
    quotaNote: "Searches served from cache do not use quota.",
    durH: "{h} h {m} min",
    durM: "{m} min",
    cacheLocal: "Local Cache (6 Hours)",
    cacheLocalSub: "Followers/following data in this browser",
    cacheClear: "Clear",
    cacheCleared: "Cleared",
    sbNoExtTitle: "MUTU∩L Bridge extension is not installed",
    sbNoExtSub: "Needed to read account lists through your own Instagram session.",
    sbNoLoginTitle: "You are not logged in to instagram.com",
    sbNoLoginSub: "Log in in an Instagram tab, then check again.",
    sbOkTitle: "Connected to Instagram",
    sbGuide: "See How to Install",
    sbBm: "Use Without Extension (Bookmark)",
    bmTitle: "Without Extension (Bookmark)",
    bmSub: "No extension. Works in Chrome on Android and Safari on iPhone.",
    bmB1: "Add the Bookmark",
    bmS1: "Add the mutual bookmark.",
    bmLaptop: "Laptop",
    bmPhone: "Phone",
    bmLapHow: "Drag the button below to your bookmarks bar.",
    bmLapBar: "Bar hidden? Press Ctrl+Shift+B.",
    bmPh1: "1. Tap Copy Code below.",
    bmPh2: "2. Bookmark this page.",
    bmPh3: "3. Edit that bookmark. Name: mutual. URL: paste the code.",
    bmCopy: "Copy Code",
    bmCopied: "Code copied",
    bmS2: "Make sure you are logged in to Instagram in the same browser.",
    bmB2: "How to Use",
    bmU1: "Enter 2 to 5 accounts and pick a mode on this page, then tap:",
    bmOpenIg: "Open Instagram & Fetch",
    bmAndroid: "Usernames copied ({u}). Open a new tab and TYPE www.instagram.com in the address bar (a link would open the app). Run the bookmark, paste the usernames, then tap Start.",
    bmU2: "In the Instagram tab, tap the address bar and type mutual. Do not press Enter. Tap the suggestion with the star (bookmark) icon. On iPhone: open the Bookmarks menu, then tap mutual.",
    bmU3: "Results appear in this tab on their own. If not, tap Copy data on Instagram, then:",
    bmPaste: "Paste Data",
    bmPastePrompt: "Paste the data from Instagram here:",
    bmPasteBad: "Data not recognised. Copy it again from the Instagram tab.",
    bmNote: "Safe delays and the 2,500 limit still apply. One fetch uses one quota.",
    guideOpen: "Open guide",
    guideSub: "Ready in 3 minutes. Setup is one time only.",
    guideB1: "First-Time Setup",
    guideB1Tag: "One time",
    guideS1: "Download and extract mutual-bridge.zip to a folder.",
    guideS2a: "Open ",
    guideS2b: ", turn on ",
    guideS2c: ", click ",
    guideS2d: ", then pick the extension folder.",
    guideS3a: "Log in to your Instagram account at ",
    guideS3b: " in the same browser.",
    guideB2: "How to Find an Intersection",
    guideU1: "Type 2 to 5 target usernames. Separate them with Enter or a comma.",
    guideU2: "Pick a relation mode:",
    guideU3a: "Press ",
    guideU3b: ", then watch the water in the Venn diagram until the results appear.",
    guideTips: "Tips",
    guideT1: "Max 2,500 accounts per list, to keep your account safe.",
    guideT2: "Private accounts you don't follow cannot be fetched.",
    guideT3: "Repeat searches within 6 hours use the cache and don't use daily quota.",
    sbOpenIg: "Open Instagram",
    sbRecheck: "Check Again",
    sbChecking: "Checking extension…",
    guideTitle: "Install the Extension",
    guideDownload: "Download Extension (.zip)",
    guideClose: "Close",
    guideNote: "The extension works in Chrome / Edge / Brave on laptops only. On a phone, use it without the extension (bookmark).",
    tosTitle: "Before You Start",
    tosSub: "Three short things you should know.",
    tos1t: "Third-Party Helper",
    tos1d: "MUTU∩L is not an Instagram/Meta product and is not affiliated with them.",
    tos2t: "Privacy & Local Session",
    tos2d: "Everything runs in your browser through your own login session. No password or account data is sent to or stored on any server.",
    tos3t: "Fair Use & Risk",
    tos3d: "Respect the daily limit. The developer is not responsible for rate-limits or account suspensions caused by excessive use.",
    tosCheck: "I understand and agree to bear the risks of using this tool myself.",
    tosStart: "Start Using MUTU∩L",
    tosPrivacy: "Privacy Policy",
    errCodes: {
      rate_limited: "Instagram is temporarily limiting requests. Try again later.",
      checkpoint: "Instagram is asking your account for verification (checkpoint). Open instagram.com first.",
      not_logged_in: "You are not logged in to instagram.com.",
      invalid: "Invalid username.",
      no_tab: "Could not open an Instagram tab.",
      error: "Something went wrong while fetching data.",
    },
    errNoExt: "The extension is not installed.",
    errNoLogin: "Not logged in to instagram.com.",
    errQuota: "Daily quota used up. Try again after the reset.",
    errBridgeLost: "Lost connection to the extension.",
    notEnough: "Fewer than 2 accounts were fetched, so no intersection can be calculated.",
    language: "Language",
    minOverlap: "Min. Overlap",
    overlapAll: "Appears in every account",
    overlapMin: "Appears in at least {n} accounts",
    overlapExclusive: "Not used in Exclusive mode",
    dec: "Decrease",
    inc: "Increase",
    hideVerified: "Hide Verified Accounts",
    ignoreCache: "Ignore Cache (Re-scrape)",
    ignoreCacheSub: "Fetch fresh data from Instagram",
    history: "Search History",
    historyClear: "Clear",
    historyEmpty: "No history yet.",
    historyResults: "{n} results",
    historyLoad: "Rerun search {t}",
    ago: { now: "just now", min: "{n} min ago", hour: "{n} h ago", day: "{n} d ago" },
    and: "&",
  },
};

let lang = document.documentElement.lang === "en" ? "en" : "id";

/** t("a.b", {x}) -> teks terjemahan dengan {x} terisi. */
function t(key, vars) {
  let v = key.split(".").reduce((o, k) => (o == null ? o : o[k]), I18N[lang]);
  if (v == null) v = key.split(".").reduce((o, k) => (o == null ? o : o[k]), I18N.id);
  if (typeof v !== "string") return v == null ? key : v;
  return vars ? v.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? "")) : v;
}

// =====================================================================
// State
// =====================================================================
const MODE_IDS = ["same_following", "same_followers", "true_mutual", "exclusive", "custom"];
const RULE_IDS = ["two_way", "one_way_outgoing", "one_way_incoming", "any_connection"];
const PER_RULE_IDS = ["following", "followers", "two_way", "one_way_outgoing", "one_way_incoming", "any_connection"];

// Warna pastel ala iOS Contacts untuk avatar inisial
const PASTELS = [
  ["#FFD8D6", "#B3261E"], ["#FFE6C7", "#9A4A00"], ["#FFF3B8", "#7A5F00"],
  ["#D4F5DD", "#1E6B34"], ["#CDEFF5", "#0B5E6E"], ["#D6E6FF", "#1B4FA0"],
  ["#E5DBFF", "#4E2DA6"], ["#FADBEF", "#8E2467"],
];

const state = {
  accounts: [],
  mode: "same_following",
  minOverlap: 2,
  overlapTouched: false,
  excludeVerified: false,
  forceRefresh: false,
  maxAmount: DEFAULT_LIMIT,
  bridge: "checking", // checking | noext | nologin | ok
  importFailed: {}, // {username: code} dari impor bookmarklet terakhir
  importRun: false,
  customRule: "two_way",
  perAccount: false,
  customRules: {}, // {username: rule}
  privateAccounts: new Set(),
  results: [],
  lastData: null,
  lastSeconds: 0,
  lastProgress: null,
  formError: null, // {key, vars, raw}
  loading: false,
};

// =====================================================================
// Helpers
// =====================================================================
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Ubah URL / "@user " jadi "user". */
function cleanUsername(raw) {
  let s = String(raw || "").trim();
  const m = s.match(/instagram\.com\/([^/?#\s]+)/i);
  if (m) s = m[1];
  return s.replace(/^@+/, "").replace(/\s+/g, "").replace(/[/?#].*$/, "").toLowerCase();
}

function initials(name) {
  const src = String(name || "?").trim();
  const parts = src.split(/[\s._]+/).filter(Boolean);
  const txt = parts.length > 1 ? parts[0][0] + parts[1][0] : src.slice(0, 2);
  return txt.toUpperCase();
}

function pastelFor(key) {
  let h = 0;
  for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PASTELS[h % PASTELS.length];
}

function joinNames(arr) {
  if (arr.length <= 1) return arr.join("");
  return arr.slice(0, -1).join(", ") + ` ${t("and")} ` + arr[arr.length - 1];
}

const CHEVRON_SVG = '<svg class="w-3 h-3 shrink-0 t2" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 4.5 6 2l2.5 2.5M3.5 7.5 6 10l2.5-2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHECK_SVG = '<svg class="w-3.5 h-3.5" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.3 5.8 10 11 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Ikon gembok monokrom (ikut warna teks), pengganti emoji
const LOCK_SVG = '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function lockIcon(cls = "") {
  const s = el("span", `inline-flex shrink-0 ${cls}`);
  s.innerHTML = LOCK_SVG;
  return s;
}

// =====================================================================
// Tema
// =====================================================================
function applyTheme(th) {
  document.documentElement.dataset.theme = th;
  $("iconSun").classList.toggle("hidden", th !== "dark");
  $("iconMoon").classList.toggle("hidden", th === "dark");
  $("themeBtn").setAttribute("aria-label", th === "dark" ? t("themeToLight") : t("themeToDark"));
  try { localStorage.setItem("mutual-theme", th); } catch {}
}
$("themeBtn").addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

// =====================================================================
// Bahasa
// =====================================================================
function applyStatic() {
  document.querySelectorAll("[data-i18n]").forEach((n) => { n.textContent = t(n.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
  document.querySelectorAll("[data-i18n-aria]").forEach((n) => { n.setAttribute("aria-label", t(n.dataset.i18nAria)); });
}

function setLang(l) {
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem("mutual-lang", l); } catch {}
  refreshAll();
}

function renderLangSeg() {
  const btns = $("langSeg").querySelectorAll("[data-lang]");
  btns.forEach((b, i) => {
    const on = b.dataset.lang === lang;
    b.setAttribute("aria-checked", String(on));
    b.tabIndex = on ? 0 : -1;
    if (on) $("langThumb").style.transform = `translateX(${i * 100}%)`;
  });
}
$("langSeg").querySelectorAll("[data-lang]").forEach((b) => {
  b.addEventListener("click", () => setLang(b.dataset.lang));
  b.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setLang(lang === "id" ? "en" : "id");
      $("langSeg").querySelector(`[data-lang="${lang}"]`).focus();
    }
  });
});

// =====================================================================
// Dropdown ala macOS (satu menu dipakai bersama)
// =====================================================================
const dd = { owner: null, onPick: null };
const ddMenu = $("ddMenu");

/** Buat tombol pemicu dropdown. options(): [{id,label,sub?}] */
function createDropdown({ options, value, onChange, ariaLabel, size = "md" }) {
  const btn = el("button", `dd-trigger w-full min-w-0 ${size === "sm" ? "h-8 text-[13px]" : "h-9 text-[14px]"} pl-3 pr-2.5 rounded-lg flex items-center gap-2 text-left`);
  btn.type = "button";
  btn.setAttribute("aria-haspopup", "listbox");
  btn.setAttribute("aria-expanded", "false");
  if (ariaLabel) btn.setAttribute("aria-label", ariaLabel);
  const label = el("span", "flex-1 min-w-0 truncate");
  btn.append(label);
  btn.insertAdjacentHTML("beforeend", CHEVRON_SVG);
  const sync = () => {
    const cur = options().find((o) => o.id === value());
    label.textContent = cur ? cur.label : "";
    btn.title = cur ? cur.label : "";
  };
  sync();
  btn._sync = sync;
  btn.addEventListener("click", () => {
    if (dd.owner === btn) return closeDropdown(true);
    openDropdown(btn, options(), value(), (id) => { onChange(id); sync(); });
  });
  btn.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openDropdown(btn, options(), value(), (id) => { onChange(id); sync(); });
    }
  });
  return btn;
}

function openDropdown(btn, options, current, onPick) {
  closeDropdown(false);
  closeSettings();
  dd.owner = btn;
  dd.onPick = onPick;
  btn.setAttribute("aria-expanded", "true");

  ddMenu.replaceChildren();
  options.forEach((o) => {
    const it = el("button", "dd-item w-full text-left rounded-lg px-2.5 py-2 flex gap-2 items-start");
    it.type = "button";
    it.setAttribute("role", "option");
    it.setAttribute("aria-selected", String(o.id === current));
    const check = el("span", "dd-check w-3.5 h-3.5 mt-[3px] shrink-0");
    if (o.id === current) check.innerHTML = CHECK_SVG;
    const txt = el("span", "min-w-0 flex-1");
    txt.append(el("span", "block text-[13.5px] leading-snug break-words", o.label));
    if (o.sub) txt.append(el("span", "dd-sub block mt-0.5 text-[12px] leading-snug break-words", o.sub));
    it.append(check, txt);
    it.addEventListener("click", () => {
      const fn = dd.onPick;
      closeDropdown(true);
      fn && fn(o.id);
    });
    ddMenu.append(it);
  });

  // posisi: di bawah pemicu, tidak pernah keluar layar
  const r = btn.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(Math.max(r.width, 260), vw - 24);
  const left = Math.min(Math.max(12, r.left), vw - width - 12);
  ddMenu.style.width = width + "px";
  ddMenu.style.left = left + "px";
  ddMenu.style.maxHeight = "";
  ddMenu.style.top = "0px";
  const h = ddMenu.scrollHeight;
  const below = vh - r.bottom - 12;
  const above = r.top - 12;
  if (h <= below - 6 || below >= above) {
    ddMenu.style.top = r.bottom + 6 + "px";
    ddMenu.style.maxHeight = Math.max(160, below - 6) + "px";
    ddMenu.style.transformOrigin = "top left";
  } else {
    const mh = Math.min(h, above - 6);
    ddMenu.style.top = r.top - 6 - mh + "px";
    ddMenu.style.maxHeight = mh + "px";
    ddMenu.style.transformOrigin = "bottom left";
  }
  ddMenu.classList.add("open");
  const sel = ddMenu.querySelector('[aria-selected="true"]') || ddMenu.firstChild;
  sel && sel.focus({ preventScroll: true });
}

function closeDropdown(returnFocus) {
  if (!dd.owner) return;
  const owner = dd.owner;
  owner.setAttribute("aria-expanded", "false");
  ddMenu.classList.remove("open");
  dd.owner = null;
  dd.onPick = null;
  if (returnFocus) owner.focus({ preventScroll: true });
}

ddMenu.addEventListener("keydown", (e) => {
  const items = [...ddMenu.querySelectorAll(".dd-item")];
  const i = items.indexOf(document.activeElement);
  if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  else if (e.key === "Home") { e.preventDefault(); items[0].focus(); }
  else if (e.key === "End") { e.preventDefault(); items[items.length - 1].focus(); }
  else if (e.key === "Escape") { e.preventDefault(); closeDropdown(true); }
  else if (e.key === "Tab") { closeDropdown(false); }
});

// =====================================================================
// Popover Pengaturan
// =====================================================================
function openSettings() {
  closeDropdown(false);
  renderHistory();
  $("settingsPop").classList.add("open");
  $("gearBtn").setAttribute("aria-expanded", "true");
  $("settingsPop").inert = false;
}
function closeSettings(returnFocus) {
  if (!$("settingsPop").classList.contains("open")) return;
  $("settingsPop").classList.remove("open");
  $("gearBtn").setAttribute("aria-expanded", "false");
  $("settingsPop").inert = true;
  if (returnFocus) $("gearBtn").focus();
}
$("settingsPop").inert = true;
$("gearBtn").addEventListener("click", () => {
  $("settingsPop").classList.contains("open") ? closeSettings() : openSettings();
});

// klik di luar / Esc / scroll / resize menutup popover
document.addEventListener("mousedown", (e) => {
  if (dd.owner && !ddMenu.contains(e.target) && !dd.owner.contains(e.target)) closeDropdown(false);
  const pop = $("settingsPop");
  if (pop.classList.contains("open") && !pop.contains(e.target) && !$("gearBtn").contains(e.target)) closeSettings();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("settingsPop").classList.contains("open") && !dd.owner
      && !document.querySelector(".modal-wrap.open")) closeSettings(true);
});
window.addEventListener("resize", () => closeDropdown(false));
window.addEventListener("scroll", (e) => {
  if (dd.owner && !ddMenu.contains(e.target)) closeDropdown(false);
}, true);

function updateGearBadge() {
  const n = overlapMax();
  const overlapActive = state.mode !== "exclusive" && state.overlapTouched && state.minOverlap < n;
  const limitActive = state.maxAmount !== DEFAULT_LIMIT;
  const active = state.excludeVerified || state.forceRefresh || overlapActive || limitActive;
  $("gearDot").classList.toggle("hidden", !active);
  $("gearBtn").setAttribute("aria-label", active ? t("settingsActive") : t("settings"));
}

function bindSwitch(id, key) {
  $(id).addEventListener("click", () => {
    state[key] = !state[key];
    $(id).setAttribute("aria-checked", String(state[key]));
    updateGearBadge();
  });
}
bindSwitch("excludeVerified", "excludeVerified");
bindSwitch("forceRefresh", "forceRefresh");

// ---------- Batas data per akun (maks 2.500 di versi publik) ----------
function effectiveLimit() {
  return state.maxAmount;
}

function loadLimit() {
  try {
    const v = JSON.parse(localStorage.getItem(LIMIT_KEY) || "null");
    if (v && Number.isFinite(v.maxAmount)) state.maxAmount = clampLimit(v.maxAmount);
  } catch {}
}
function saveLimit() {
  try { localStorage.setItem(LIMIT_KEY, JSON.stringify({ maxAmount: state.maxAmount })); } catch {}
}
function clampLimit(n) {
  n = Math.round(Number(n));
  if (!Number.isFinite(n)) return DEFAULT_LIMIT;
  return Math.max(LIMIT_MIN, Math.min(LIMIT_MAX, n));
}

function syncLimit() {
  const input = $("maxAmount");
  if (document.activeElement !== input) input.value = state.maxAmount;
  $("limitHint").textContent = t("limitHint");
  updateGearBadge();
}

$("maxAmount").addEventListener("change", (e) => {
  state.maxAmount = clampLimit(e.target.value);
  e.target.value = state.maxAmount;
  saveLimit();
  syncLimit();
});
$("maxAmount").addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur(); });

// ---------- Modal umum (ToS, panduan pasang) ----------
function openModal(id) {
  const m = $(id);
  m._returnFocus = document.activeElement;
  m.classList.add("open");
  m.setAttribute("aria-hidden", "false");
  m.inert = false;
}
function closeModal(id) {
  const m = $(id);
  if (!m.classList.contains("open")) return;
  m.classList.remove("open");
  m.setAttribute("aria-hidden", "true");
  m.inert = true;
  if (m._returnFocus && m._returnFocus.focus) m._returnFocus.focus();
}
["tosModal", "guideModal"].forEach((id) => { $(id).inert = true; });

// ---------- Syarat & Ketentuan (wajib, sekali) ----------
function tosAccepted() {
  try { return localStorage.getItem(TOS_KEY) === "1"; } catch { return false; }
}
function showTos() {
  $("tosCheck").checked = false;
  $("tosStart").disabled = true;
  openModal("tosModal");
  $("tosCheck").focus();
}
$("tosCheck").addEventListener("change", () => { $("tosStart").disabled = !$("tosCheck").checked; });
$("tosStart").addEventListener("click", () => {
  if (!$("tosCheck").checked) return;
  try { localStorage.setItem(TOS_KEY, "1"); } catch {}
  closeModal("tosModal");
  checkBridge();
  if (pendingImport) { const p = pendingImport; pendingImport = null; importPayload(p); }
});
// ToS tidak bisa ditutup dengan Esc / klik latar; fokus dijaga di dalam modal
$("tosModal").addEventListener("keydown", (e) => {
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return; }
  if (e.key === "Tab") {
    const f = [...$("tosModal").querySelectorAll("input,button:not(:disabled),a[href]")];
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    e.preventDefault();
    f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
  }
});

// ---------- Panduan pasang ekstensi ----------
// Isi panduan statis (data-i18n), cukup diterjemahkan oleh applyStatic().
function renderGuide() {}
function openGuide() {
  closeDropdown(false);
  closeSettings();
  openModal("guideModal");
  $("guideX").focus();
}
$("helpBtn").addEventListener("click", openGuide);
$("guideX").addEventListener("click", () => closeModal("guideModal"));
$("guideClose").addEventListener("click", () => closeModal("guideModal"));
$("guideModal").querySelector(".modal-backdrop").addEventListener("click", () => closeModal("guideModal"));
$("guideModal").addEventListener("keydown", (e) => {
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeModal("guideModal"); }
});

// ---------- Banner status ekstensi & login Instagram ----------
async function checkBridge() {
  state.bridge = "checking";
  renderBanner();
  const r = await bridge.ping();
  state.bridge = !r.installed ? "noext" : !r.loggedIn ? "nologin" : "ok";
  renderBanner();
  return state.bridge;
}

function renderBanner() {
  const b = $("statusBanner");
  const s = state.bridge;
  const show = s !== "ok";
  b.classList.toggle("hidden", !show);
  if (!show) return;
  const map = {
    checking: ["sbChecking", null],
    noext: ["sbNoExtTitle", "sbNoExtSub"],
    nologin: ["sbNoLoginTitle", "sbNoLoginSub"],
  };
  const [title, sub] = map[s];
  $("sbTitle").textContent = t(title);
  $("sbSub").textContent = sub ? t(sub) : "";
  $("sbSub").classList.toggle("hidden", !sub);
  $("sbGuideBtn").classList.toggle("hidden", s === "checking");
  $("sbBmRow").classList.toggle("hidden", s !== "noext");
  $("sbIgBtn").classList.toggle("hidden", s !== "nologin");
  $("sbRecheckBtn").classList.toggle("hidden", s === "checking");
  $("sbSpin").classList.toggle("hidden", s !== "checking");
  $("sbWarn").classList.toggle("hidden", s === "checking");
}
$("sbGuideBtn").addEventListener("click", openGuide);

// ---------- Mode HP: bookmarklet ----------
// Bookmarklet berjalan di tab instagram.com, menarik data dengan sesi login pengguna,
// lalu mengirimnya ke sini lewat postMessage (atau clipboard sebagai cadangan).
const IG_ORIGIN = "https://www.instagram.com";
const USER_RE = /^[a-z0-9._]{1,30}$/;

function openBm() {
  closeDropdown(false);
  closeSettings();
  closeModal("guideModal");
  $("bmOpenErr").classList.add("hidden");
  $("bmPasteMsg").classList.add("hidden");
  openModal("bmModal");
  $("bmX").focus();
}
["bmX", "bmClose"].forEach((id) => $(id).addEventListener("click", () => closeModal("bmModal")));
$("bmModal").inert = true;
$("bmModal").querySelector(".modal-backdrop").addEventListener("click", () => closeModal("bmModal"));
$("bmModal").addEventListener("keydown", (e) => {
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeModal("bmModal"); }
});
$("sbBmBtn").addEventListener("click", openBm);
$("guideBmBtn").addEventListener("click", openBm);

// Pilihan perangkat di langkah pasang bookmark (default: tebak dari layar sentuh)
let bmDev = window.matchMedia("(pointer: coarse)").matches ? "phone" : "laptop";
function renderBmDev() {
  $("bmDevSeg").querySelectorAll("[data-dev]").forEach((b, i) => {
    const on = b.dataset.dev === bmDev;
    b.setAttribute("aria-checked", String(on));
    b.tabIndex = on ? 0 : -1;
    if (on) $("bmDevThumb").style.transform = `translateX(${i * 100}%)`;
  });
  $("bmDevLaptop").classList.toggle("hidden", bmDev !== "laptop");
  $("bmDevPhone").classList.toggle("hidden", bmDev !== "phone");
  $("bmCopyWrap").classList.toggle("hidden", bmDev !== "phone"); // laptop cukup seret
}
$("bmDevSeg").querySelectorAll("[data-dev]").forEach((b) => {
  b.addEventListener("click", () => { bmDev = b.dataset.dev; renderBmDev(); });
});
renderBmDev();

const BM_URL = self.MUTUL_BOOKMARKLET || "";
$("bmDrag").setAttribute("href", BM_URL);
$("bmDrag").addEventListener("click", (e) => e.preventDefault()); // hanya untuk diseret ke bookmark bar

let bmCopyTimer;
$("bmCopy").addEventListener("click", async () => {
  const ok = await copyText(BM_URL);
  $("bmCopyLabel").textContent = ok ? t("bmCopied") : t("copyFail");
  clearTimeout(bmCopyTimer);
  bmCopyTimer = setTimeout(() => { $("bmCopyLabel").textContent = t("bmCopy"); }, 2200);
});

function b64url(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Buka tab Instagram dengan "job" (akun, jenis daftar, batas). Tab ini jadi opener-nya.
$("bmOpenIg").addEventListener("click", () => {
  if (chipInput.value.trim()) { addAccounts(chipInput.value); chipInput.value = ""; }
  const names = [...new Set(state.accounts)];
  const err = $("bmOpenErr");
  if (names.length < MIN_ACC) {
    err.textContent = t("errNeed2");
    err.classList.remove("hidden");
    return;
  }
  if (bridge.quota.get().remaining <= 0) {
    err.textContent = t("errQuota");
    err.classList.remove("hidden");
    return;
  }
  err.classList.add("hidden");
  const need = MutualMatcher.REQUIRED[state.mode];
  const job = { v: 1, u: names, k: need.length === 2 ? "both" : need[0], m: effectiveLimit(), mode: state.mode, o: location.origin, auto: true };
  const code = b64url(job);
  // Android: link instagram.com dari situs lain dilempar ke aplikasi Instagram.
  // Alamat yang DIKETIK sendiri tetap terbuka di Chrome, jadi minta pengguna mengetiknya.
  if (/Android/i.test(navigator.userAgent)) {
    copyText(names.join(", "));
    err.style.color = "";
    err.textContent = t("bmAndroid", { u: names.map((n) => "@" + n).join(", ") });
    err.classList.remove("hidden");
    return;
  }
  err.style.color = "var(--red)";
  window.open(`${IG_ORIGIN}/#mutul=${code}`, "mutul:" + code);
});

function cleanImportUser(u) {
  if (!u || typeof u !== "object") return null;
  const pk = String(u.pk || "");
  const username = String(u.username || "").toLowerCase();
  if (!/^\d{1,25}$/.test(pk) || !USER_RE.test(username)) return null;
  const pic = typeof u.profile_pic_url === "string" && /^https:\/\//.test(u.profile_pic_url) ? u.profile_pic_url.slice(0, 1000) : "";
  return { pk, username, full_name: String(u.full_name || "").slice(0, 150), profile_pic_url: pic, is_verified: u.is_verified === true, follower_count: null };
}

const IMPORT_ERR = { PRIVATE_ACCOUNT: "private", NOT_FOUND: "not_found", RATE_LIMITED: "rate_limited", CHECKPOINT: "checkpoint", NOT_LOGGED_IN: "not_logged_in" };

/** Terima data dari bookmarklet: validasi, simpan ke cache, lalu hitung irisan. */
let pendingImport = null;
async function importPayload(p) {
  if (!p || p.type !== "MUTUL_IMPORT" || p.v !== 1 || !Array.isArray(p.names) || !p.accounts) return false;
  if (state.loading) return false;
  // data datang sebelum syarat disetujui: simpan, lanjutkan setelah "Mulai"
  if (!tosAccepted()) { pendingImport = p; showTos(); return true; }
  const names = p.names.map((s) => String(s).toLowerCase()).filter((s) => USER_RE.test(s)).slice(0, MAX_ACC);
  if (names.length < MIN_ACC) return false;
  const kinds = (Array.isArray(p.kinds) ? p.kinds : []).filter((k) => k === "following" || k === "followers");
  if (!kinds.length) return false;
  const limit = clampLimit(p.maxAmount);

  const failedMap = {};
  for (const u of names) {
    const a = p.accounts[u];
    if (!a || typeof a !== "object") { failedMap[u] = "error"; continue; }
    if (a.error) { failedMap[u] = IMPORT_ERR[a.error] || "error"; continue; }
    const trunc = Array.isArray(a.truncated) ? a.truncated : [];
    for (const k of kinds) {
      const list = Array.isArray(a[k]) ? a[k].slice(0, LIMIT_MAX) : [];
      const users = list.map(cleanImportUser).filter(Boolean);
      await bridge.cache.set(u, k, users, trunc.includes(k), limit);
    }
  }

  // mode: pakai mode dari job bila datanya cukup, kalau tidak pilih yang cocok
  const fits = (m) => MutualMatcher.REQUIRED[m].every((k) => kinds.includes(k));
  let mode = MODE_IDS.includes(p.mode) && fits(p.mode) ? p.mode : state.mode;
  if (!fits(mode)) mode = kinds.length === 2 ? "true_mutual" : kinds[0] === "followers" ? "same_followers" : "same_following";

  closeModal("bmModal");
  closeModal("guideModal");
  state.accounts = names;
  state.maxAmount = limit;
  saveLimit();
  syncLimit();
  state.importFailed = failedMap;
  renderChips();
  setMode(mode);
  bridge.quota.consume(); // satu pencarian HP = satu kuota
  renderQuota();
  state.importRun = true;
  await run();
  state.importFailed = {};
  return true;
}

window.addEventListener("message", (ev) => {
  if (ev.origin !== IG_ORIGIN) return;
  importPayload(ev.data);
});

// Dibuka oleh bookmarklet tanpa opener: beri tahu bahwa halaman siap menerima data
if (/^#import\b/.test(location.hash) && window.opener) {
  try { window.opener.postMessage({ type: "MUTUL_READY" }, IG_ORIGIN); } catch {}
  history.replaceState(null, "", location.pathname + location.search);
}

// Cadangan: tempel data yang disalin bookmarklet
$("bmPaste").addEventListener("click", async () => {
  const msg = $("bmPasteMsg");
  const show = (text, bad) => { msg.textContent = text; msg.style.color = bad ? "var(--red)" : ""; msg.classList.remove("hidden"); };
  let text = "";
  try { text = await navigator.clipboard.readText(); } catch {}
  if (!text) text = window.prompt(t("bmPastePrompt")) || "";
  text = text.trim();
  if (!text.startsWith("MUTUL1:")) return show(t("bmPasteBad"), true);
  let data = null;
  try { data = JSON.parse(text.slice(7)); } catch {}
  if (!(await importPayload(data))) show(t("bmPasteBad"), true);
});
$("sbRecheckBtn").addEventListener("click", checkBridge);
window.addEventListener("focus", () => { if (state.bridge !== "ok" && !state.loading && tosAccepted()) checkBridge(); });

// ---------- Kuota harian ----------
function fmtDuration(ms) {
  const mins = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? t("durH", { h, m }) : t("durM", { m });
}

function renderQuota() {
  const q = bridge.quota.get();
  const left = q.remaining;
  $("quotaLabel").textContent = t("quotaLabel", { n: left, max: q.max });
  $("quotaBar").style.width = `${(left / q.max) * 100}%`;
  $("quotaBar").classList.toggle("low", left <= 1);
  const used = q.used > 0;
  $("quotaSub").textContent = left === 0
    ? t("quotaFull", { t: fmtDuration(q.resetAt - Date.now()) })
    : used ? `${t("quotaReset", { t: fmtDuration(q.resetAt - Date.now()) })} · ${t("quotaNote")}` : t("quotaNote");
  updateRunEnabled();
}

function updateRunEnabled() {
  const exhausted = bridge.quota.get().remaining <= 0;
  $("runBtn").disabled = state.loading || exhausted;
}
setInterval(() => { if (!state.loading) renderQuota(); }, 30000);

// ---------- Cache lokal ----------
let cacheTimer;
$("cacheClearBtn").addEventListener("click", async () => {
  await bridge.cache.clear();
  $("cacheClearBtn").textContent = t("cacheCleared");
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(() => { $("cacheClearBtn").textContent = t("cacheClear"); }, 1800);
});



// =====================================================================
// Chip input
// =====================================================================
const chipInput = $("chipInput");

function addAccounts(raw) {
  const parts = String(raw).split(/[,\n\s]+/).map(cleanUsername).filter(Boolean);
  let added = false;
  for (const u of parts) {
    if (state.accounts.length >= MAX_ACC) { flashHint("errMax"); break; }
    if (!/^[a-z0-9._]{1,30}$/.test(u)) { flashHint("errInvalid", { u }); continue; }
    if (state.accounts.includes(u)) { flashHint("errDup", { u }); continue; }
    state.accounts.push(u);
    added = true;
  }
  if (added) renderChips();
  return added;
}

function removeAccount(i) {
  const [u] = state.accounts.splice(i, 1);
  state.privateAccounts.delete(u);
  delete state.customRules[u];
  renderChips();
  chipInput.focus();
}

let hintTimer;
function flashHint(key, vars) {
  const h = $("chipHint");
  h.textContent = t(key, vars);
  h.style.color = "var(--red)";
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => { h.textContent = t("chipHint"); h.style.color = ""; }, 2200);
}

function renderChips() {
  const box = $("chips");
  box.replaceChildren();
  state.accounts.forEach((u, i) => {
    const priv = state.privateAccounts.has(u);
    const chip = el("span", `chip ${priv ? "private" : ""} inline-flex items-center gap-1 h-8 pl-3 pr-1 rounded-full text-[14px] fade-in max-w-full`);
    if (priv) {
      const lock = lockIcon("-ml-0.5 t2");
      lock.setAttribute("role", "img");
      lock.setAttribute("aria-label", t("privateChip"));
      chip.title = t("privateChip");
      chip.append(lock);
    }
    chip.append(el("span", "truncate", "@" + u));
    const x = el("button", "w-6 h-6 rounded-full flex items-center justify-center text-[13px] leading-none shrink-0");
    x.type = "button";
    x.innerHTML = '<svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    x.setAttribute("aria-label", t("removeAria", { u }));
    x.addEventListener("click", (e) => { e.stopPropagation(); removeAccount(i); });
    chip.append(x);
    box.append(chip);
  });
  const full = state.accounts.length >= MAX_ACC;
  chipInput.disabled = full;
  chipInput.placeholder = full ? t("phFull") : state.accounts.length ? t("phMore") : t("phEmpty");
  chipInput.setAttribute("aria-label", t("accounts"));
  $("chipCount").textContent = t("countOf", { n: state.accounts.length, max: MAX_ACC });
  syncOverlap();
  renderVenn();
  syncCustomPanel();
}

chipInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === ",") {
    e.preventDefault();
    if (chipInput.value.trim()) {
      addAccounts(chipInput.value);
      chipInput.value = "";
      renderVenn();
    } else if (e.key === "Enter") {
      run();
    }
  } else if (e.key === "Backspace" && !chipInput.value && state.accounts.length) {
    removeAccount(state.accounts.length - 1);
  }
});
chipInput.addEventListener("input", () => {
  if (/\s/.test(chipInput.value) && !chipInput.value.includes("instagram.com")) {
    addAccounts(chipInput.value);
    chipInput.value = "";
  }
  renderVenn();
});
chipInput.addEventListener("paste", (e) => {
  e.preventDefault();
  addAccounts(e.clipboardData.getData("text"));
  chipInput.value = "";
  renderVenn();
});
chipInput.addEventListener("blur", () => {
  if (chipInput.value.trim()) {
    addAccounts(chipInput.value);
    chipInput.value = "";
    renderVenn();
  }
});
$("chipBox").addEventListener("click", () => chipInput.focus());

// =====================================================================
// Segmented control mode
// =====================================================================
function renderSeg() {
  const seg = $("seg");
  seg.querySelectorAll(".seg-btn").forEach((b) => b.remove());
  MODE_IDS.forEach((id, i) => {
    const b = el("button", "seg-btn relative z-10 h-8 rounded-[8px] text-[12px] sm:text-[13px] font-medium truncate px-1", t(`modes.${id}.label`));
    b.type = "button";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(state.mode === id));
    b.tabIndex = state.mode === id ? 0 : -1;
    b.disabled = state.loading;
    b.addEventListener("click", () => setMode(id));
    b.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const next = (i + (e.key === "ArrowRight" ? 1 : MODE_IDS.length - 1)) % MODE_IDS.length;
      setMode(MODE_IDS[next]);
      seg.querySelectorAll(".seg-btn")[next].focus();
    });
    seg.append(b);
  });
  moveThumb();
}

function moveThumb() {
  const idx = MODE_IDS.indexOf(state.mode);
  $("segThumb").style.transform = `translateX(${idx * 100}%)`;
  $("modeDesc").textContent = t(`modes.${state.mode}.desc`);
}

function setMode(id) {
  state.mode = id;
  $("seg").querySelectorAll(".seg-btn").forEach((b, i) => {
    const on = MODE_IDS[i] === id;
    b.setAttribute("aria-checked", String(on));
    b.tabIndex = on ? 0 : -1;
  });
  moveThumb();
  syncOverlap();
  applyRegion();
  syncCustomPanel();
}

// =====================================================================
// Panel Custom
// =====================================================================
function setPanel(id, open) {
  const p = $(id);
  p.classList.toggle("open", open);
  p.setAttribute("aria-hidden", String(!open));
  p.inert = !open;
}

function ruleOptions() {
  return RULE_IDS.map((id) => ({ id, label: t(`rules.${id}.label`), sub: t(`rules.${id}.sub`) }));
}
function perRuleOptions() {
  return PER_RULE_IDS.map((id) => ({ id, label: t(`perRules.${id}.label`) }));
}

function ruleFor(u) {
  return state.perAccount ? state.customRules[u] || state.customRule : state.customRule;
}

function renderCustomRule() {
  const slot = $("customRuleSlot");
  slot.replaceChildren(createDropdown({
    options: ruleOptions,
    value: () => state.customRule,
    ariaLabel: t("customRuleLabel"),
    onChange: (id) => { state.customRule = id; renderPerAccount(); },
  }));
}

function renderPerAccount() {
  const box = $("perAccountRows");
  box.replaceChildren();
  if (!state.accounts.length) {
    box.append(el("div", "px-4 py-3 text-[13px] t2", t("addFirst")));
  }
  state.accounts.forEach((u, i) => {
    const row = el("div", "row flex items-center justify-between gap-3 px-4 min-h-[48px] py-2");
    const name = el("div", "min-w-0 flex-1 flex items-center gap-2");
    name.append(el("span", "text-[12px] t2 w-4 shrink-0", String.fromCharCode(65 + i)));
    if (state.privateAccounts.has(u)) name.append(lockIcon("t2"));
    name.append(el("span", "truncate text-[14px]", "@" + u));
    const slot = el("div", "w-[52%] max-w-[220px] min-w-0 shrink-0");
    slot.append(createDropdown({
      size: "sm",
      options: perRuleOptions,
      value: () => ruleFor(u),
      ariaLabel: t("ruleAria", { u }),
      onChange: (id) => { state.customRules[u] = id; renderCustomSummary(); },
    }));
    row.append(name, slot);
    box.append(row);
  });
  renderCustomSummary();
}

function renderCustomSummary() {
  const list = state.accounts;
  const p = $("customSummary");
  if (list.length < 2) { p.textContent = t("summaryNeed2"); return; }
  const groups = [];
  list.forEach((u) => {
    const r = ruleFor(u);
    const g = groups.find((x) => x.rule === r);
    if (g) g.names.push("@" + u); else groups.push({ rule: r, names: ["@" + u] });
  });
  const parts = groups.map((g) => t(`perRules.${g.rule}.phrase`, { t: joinNames(g.names) }));
  p.textContent = t("summary", { parts: parts.join(t("summaryJoin")) });
}

function syncCustomPanel() {
  const on = state.mode === "custom";
  setPanel("customPanel", on);
  setPanel("perAccountPanel", on && state.perAccount);
  $("perAccount").setAttribute("aria-checked", String(state.perAccount));
  if (on) renderPerAccount();
}

$("perAccount").addEventListener("click", () => {
  state.perAccount = !state.perAccount;
  if (state.perAccount) {
    state.accounts.forEach((u) => { if (!state.customRules[u]) state.customRules[u] = state.customRule; });
  }
  syncCustomPanel();
});

// =====================================================================
// Min overlap (di popover pengaturan)
// =====================================================================
function overlapMax() {
  return Math.max(MIN_ACC, state.accounts.length);
}

function syncOverlap() {
  const n = overlapMax();
  if (!state.overlapTouched || state.minOverlap > n) state.minOverlap = n;
  state.minOverlap = Math.max(2, Math.min(state.minOverlap, n));
  $("overlapVal").textContent = state.minOverlap;
  $("overlapMax").textContent = n;
  $("overlapDec").disabled = state.minOverlap <= 2;
  $("overlapInc").disabled = state.minOverlap >= n;
  const exclusive = state.mode === "exclusive";
  $("overlapRow").classList.toggle("disabled", exclusive);
  $("overlapHint").textContent = exclusive
    ? t("overlapExclusive")
    : state.minOverlap === n ? t("overlapAll") : t("overlapMin", { n: state.minOverlap });
  updateGearBadge();
}
$("overlapDec").addEventListener("click", () => { state.overlapTouched = true; state.minOverlap--; syncOverlap(); });
$("overlapInc").addEventListener("click", () => { state.overlapTouched = true; state.minOverlap++; syncOverlap(); });

// =====================================================================
// Riwayat pencarian
// =====================================================================
function loadHistory() {
  try {
    const h = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(h) ? h : [];
  } catch { return []; }
}
function saveHistory(list) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, HISTORY_MAX))); } catch {}
}
function historySig(e) {
  return JSON.stringify([e.accounts, e.mode, e.mode === "custom" ? [e.customRule, e.perAccount, e.customRules] : null]);
}
function pushHistory(entry) {
  const sig = historySig(entry);
  saveHistory([entry, ...loadHistory().filter((e) => historySig(e) !== sig)]);
}

function timeAgo(ts) {
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 60) return t("ago.now");
  if (s < 3600) return t("ago.min", { n: Math.floor(s / 60) });
  if (s < 86400) return t("ago.hour", { n: Math.floor(s / 3600) });
  return t("ago.day", { n: Math.floor(s / 86400) });
}

function renderHistory() {
  const box = $("histList");
  box.replaceChildren();
  const list = loadHistory();
  $("histClear").classList.toggle("hidden", !list.length);
  if (!list.length) {
    box.append(el("div", "px-1.5 py-2 text-[12.5px] t2", t("historyEmpty")));
    return;
  }
  list.forEach((e) => {
    const names = (e.accounts || []).map((u) => "@" + u);
    const b = el("button", "hist-item w-full text-left rounded-lg px-1.5 py-2 flex items-center gap-2.5 min-w-0");
    b.type = "button";
    b.setAttribute("aria-label", t("historyLoad", { t: names.join(", ") }));
    const body = el("span", "min-w-0 flex-1");
    body.append(el("span", "block truncate text-[13px]", names.join(" ∩ ")));
    const modeLabel = t(`modes.${e.mode}.label`);
    body.append(el("span", "block truncate text-[11.5px] t2",
      `${modeLabel} · ${t("historyResults", { n: e.total ?? 0 })} · ${timeAgo(e.time)}`));
    b.append(body);
    b.insertAdjacentHTML("beforeend", '<svg class="w-3.5 h-3.5 t2 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>');
    b.addEventListener("click", () => restoreHistory(e));
    box.append(b);
  });
}

function restoreHistory(e) {
  if (state.loading) return;
  state.accounts = (e.accounts || []).slice(0, MAX_ACC);
  state.privateAccounts.clear();
  state.customRule = RULE_IDS.includes(e.customRule) ? e.customRule : "two_way";
  state.perAccount = !!e.perAccount;
  state.customRules = { ...(e.customRules || {}) };
  if (e.minOverlap) { state.minOverlap = e.minOverlap; state.overlapTouched = e.minOverlap < state.accounts.length; }
  chipInput.value = "";
  renderCustomRule();
  renderChips();
  setMode(MODE_IDS.includes(e.mode) ? e.mode : "same_following");
  closeSettings();
  run();
}

$("histClear").addEventListener("click", () => { saveHistory([]); renderHistory(); });

// =====================================================================
// Venn + Liquid Progress
// =====================================================================
const REGION = {
  lens: { top: 30.7, bottom: 169.3 },  // A ∩ B
  crescent: { top: 20, bottom: 180 },  // A - B
};
const WAVE_AMP = { front: 5, back: 4 };

function wavePath(wavelength, amp, phase = 0) {
  let d = `M0 ${(Math.sin(phase) * amp).toFixed(2)}`;
  for (let x = 4; x <= 640; x += 4) {
    const y = Math.sin((x / wavelength) * Math.PI * 2 + phase) * amp;
    d += ` L${x} ${y.toFixed(2)}`;
  }
  return d + " L640 220 L0 220 Z";
}
$("waveFront").setAttribute("d", wavePath(80, WAVE_AMP.front));
$("waveBack").setAttribute("d", wavePath(160, WAVE_AMP.back, 1.3));

const liquid = { shown: 0, target: 0, ceil: 0, raf: 0, last: 0 };
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function applyRegion() {
  $("fillArea").setAttribute("mask", state.mode === "exclusive" ? "url(#maskCrescent)" : "url(#maskLens)");
  drawLevel();
}

function drawLevel() {
  const r = state.mode === "exclusive" ? REGION.crescent : REGION.lens;
  const p = Math.max(0, Math.min(100, liquid.shown)) / 100;
  const empty = r.bottom + WAVE_AMP.front + 1;
  const full = r.top - WAVE_AMP.front - 2;
  const y = empty + (full - empty) * p;
  $("waterLevel").setAttribute("transform", `translate(0 ${y.toFixed(2)})`);
  $("progressPct").textContent = `${Math.round(liquid.shown)}%`;
}

function tickLiquid(now) {
  const dt = liquid.last ? Math.min(0.1, (now - liquid.last) / 1000) : 0.016;
  liquid.last = now;
  if (liquid.shown < liquid.target) {
    liquid.shown += Math.max(0.15, (liquid.target - liquid.shown) * 4 * dt);
    if (liquid.shown > liquid.target) liquid.shown = liquid.target;
  } else if (liquid.ceil > liquid.shown) {
    // langkah lama: naik pelan, tak pernah melewati akhir langkah itu
    liquid.shown += (liquid.ceil - liquid.shown) * 0.06 * dt;
  }
  drawLevel();
  liquid.raf = state.loading || liquid.shown < liquid.target ? requestAnimationFrame(tickLiquid) : 0;
}

function setProgress(pct, ceil) {
  liquid.target = Math.max(liquid.target, pct);
  liquid.ceil = Math.max(liquid.target, ceil ?? pct);
  if (reduceMotion) { liquid.shown = liquid.target; drawLevel(); return; }
  if (!liquid.raf) { liquid.last = 0; liquid.raf = requestAnimationFrame(tickLiquid); }
}

function resetProgress() {
  cancelAnimationFrame(liquid.raf);
  Object.assign(liquid, { shown: 0, target: 0, ceil: 0, raf: 0, last: 0 });
  drawLevel();
}

function shortName(u) {
  return u.length > 13 ? "@" + u.slice(0, 12) + "…" : "@" + u;
}

function renderVenn() {
  const typed = cleanUsername(chipInput.value);
  const list = [...state.accounts];
  if (typed && list.length < MAX_ACC && !list.includes(typed)) list.push(typed);
  const a = list[0];
  const b = list[1];
  const extra = list.length - 2;
  // di dalam SVG cukup tanda teks; ikon gembok ada di chip
  const lockA = "";
  const lockB = "";
  $("vennAText").textContent = a ? initials(a) : "A";
  $("vennBText").textContent = b ? initials(b) : "B";
  $("vennAText").classList.toggle("filled", !!a);
  $("vennBText").classList.toggle("filled", !!b);
  $("vennAName").textContent = a ? lockA + shortName(a) : "";
  $("vennBName").textContent = b ? lockB + shortName(b) + (extra > 0 ? ` +${extra}` : "") : "";

  if (!state.loading) {
    $("emptyText").textContent = !list.length
      ? t("emptyIdle")
      : list.length === 1 ? t("emptyOne", { u: a }) : list.map((u) => "@" + u).join(", ");
  }
}

/** Teks progres dari event server, diterjemahkan di sisi frontend. */
function progressText(ev) {
  const what = t(`what.${ev.what || "data"}`);
  const label = ev.account ? `@${ev.account} (${ev.index}/${ev.total})` : "";
  switch (ev.stage) {
    case "prepare": return t("prog.prepare");
    case "start": case "login": case "resolve": case "fetch":
      return t(`prog.${ev.stage}`, { what, label });
    case "done": return t(ev.source === "cache" ? "prog.doneCache" : "prog.doneLive", { what, label });
    case "match": return t("prog.match");
    case "complete": return t("prog.complete");
    case "partial": return t("prog.partial");
    default: return ev.message || "";
  }
}

// =====================================================================
// View & loading
// =====================================================================
function showView(name) {
  $("emptyState").classList.toggle("hidden", name === "result");
  $("resultView").classList.toggle("hidden", name !== "result");
}

function renderRunLabel() {
  const busy = state.loading;
  $("runLabel").textContent = state.loading ? t("running") : t("run");
  $("runLabel").classList.toggle("text-[15px]", busy);
  $("runSpinner").classList.toggle("hidden", !busy);
}

function setLoading(on) {
  state.loading = on;
  updateRunEnabled();
  $("runSpinner").classList.toggle("hidden", !on);
  renderRunLabel();
  $("venn").classList.toggle("is-loading", on);
  $("progressPct").classList.toggle("hidden", !on);
  $("seg").querySelectorAll(".seg-btn").forEach((b) => { b.disabled = on; });
  if (on) {
    $("venn").classList.remove("is-done");
    resetProgress();
    showView("empty");
    state.lastProgress = { stage: "prepare" };
    $("emptyText").textContent = t("prog.prepare");
    setProgress(0, 1);
  } else {
    state.lastProgress = null;
    renderVenn();
  }
}

function showFormError(err) {
  state.formError = err || null;
  renderFormError();
}
function renderFormError() {
  const p = $("formError");
  const e = state.formError;
  p.textContent = !e ? "" : e.raw != null ? t("errPrefix") + e.raw : t(e.key, e.vars);
  p.classList.toggle("hidden", !e);
}

// =====================================================================
// Hasil
// =====================================================================
function isPrivateFail(f) {
  return f.code === "private" || (!f.code && /private/i.test(f.reason || ""));
}

function note(text, tone) {
  const box = el("div", `note-${tone} flex items-start gap-2.5 rounded-xl px-4 py-3 text-[13px] leading-relaxed`);
  if (tone === "lock") box.append(lockIcon("mt-[4px] t2"));
  else box.append(el("span", `dot-${tone} mt-[7px] w-1.5 h-1.5 rounded-full shrink-0`));
  box.append(el("span", "", text));
  return box;
}

function renderSummary(data, seconds) {
  $("statTotal").textContent = data.total.toLocaleString(lang === "id" ? "id-ID" : "en-US");
  $("statMeta").textContent = `${t(`modes.${data.mode}.label`)} · ${t("seconds", { s: seconds.toFixed(1) })}`;

  const src = $("sources");
  src.replaceChildren();
  Object.entries(data.cache_status || {}).forEach(([u, s]) => {
    const item = el("span", "inline-flex items-center gap-1.5");
    const dot = el("span", `w-1.5 h-1.5 rounded-full ${s === "cache" ? "dot-ok" : ""}`);
    if (s !== "cache") dot.style.background = "var(--accent)";
    item.append(dot, el("span", "", `@${u} · ${s === "cache" ? t("srcCache") : t("srcLive")}`));
    src.append(item);
  });

  // banner private di atas hasil
  const locks = $("lockBanners");
  locks.replaceChildren();
  const failed = data.failed || [];
  failed.filter(isPrivateFail).forEach((f) => locks.append(note(t("privateBanner", { u: f.username }), "lock")));

  const alerts = $("alerts");
  alerts.replaceChildren();
  if (data.message) alerts.append(note(t("notEnough"), "error"));
  failed.filter((f) => !isPrivateFail(f)).forEach((f) => {
    const text = f.code === "not_found" ? t("notFound", { u: f.username }) : t("failed", { u: f.username, r: t(`errCodes.${f.code || "error"}`) });
    alerts.append(note(text, "error"));
  });
  if (data.truncated && data.truncated.length) {
    const cap = Number(data.max_amount || DEFAULT_LIMIT).toLocaleString(lang === "id" ? "id-ID" : "en-US");
    alerts.append(note(t("truncated", { n: cap, t: joinNames(data.truncated.map((u) => "@" + u)) }), "warn"));
  }
}

function avatar(u) {
  const [bg, fg] = pastelFor(u.username);
  const wrap = el("div", "w-12 h-12 shrink-0 rounded-full overflow-hidden flex items-center justify-center");
  const fallback = () => {
    wrap.style.background = bg;
    const s = el("span", "text-[17px] font-semibold", initials(u.full_name || u.username));
    s.style.color = fg;
    wrap.replaceChildren(s);
  };
  if (!u.profile_pic_url) { fallback(); return wrap; }
  wrap.style.background = "var(--fill)";
  const img = el("img", "w-full h-full object-cover");
  img.alt = "";
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";
  img.onerror = fallback;
  img.src = u.profile_pic_url;
  wrap.append(img);
  return wrap;
}

const REL_ORDER = ["mutual", "outgoing", "incoming", "following", "followers"];

function relationPills(u) {
  const rel = u.relations || {};
  const order = u.found_in || Object.keys(rel);
  const groups = {};
  order.forEach((nm) => {
    const r = rel[nm];
    if (r) (groups[r] = groups[r] || []).push("@" + nm);
  });
  const pills = REL_ORDER.filter((k) => groups[k]).map((k) => ({ kind: k, text: t(`rel.${k}`, { t: joinNames(groups[k]) }) }));
  if (!pills.length && order.length) {
    pills.push({ kind: "", text: t("connectedVia", { t: joinNames(order.map((n) => "@" + n)) }) });
  }
  return pills;
}

function card(u) {
  const c = el("div", "card-solid rounded-2xl p-5 flex items-center gap-4 min-w-0 fade-in");
  const body = el("div", "flex-1 min-w-0");
  const nameRow = el("div", "flex items-center gap-1.5 min-w-0");
  nameRow.append(el("span", "truncate text-[16px] font-semibold tracking-[-0.01em]", u.full_name || u.username));
  if (u.is_verified) {
    const v = el("span", "shrink-0 accent");
    v.innerHTML = '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" role="img"><path d="M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9L3.2 15.8l1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path d="m8.5 12 2.3 2.3 4.7-4.6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    v.firstChild.setAttribute("aria-label", t("verified"));
    nameRow.append(v);
  }
  body.append(nameRow);
  body.append(el("div", "truncate text-[14px] t2", "@" + u.username));

  const pills = relationPills(u);
  if (pills.length) {
    const wrap = el("div", "mt-2 flex flex-wrap gap-1.5 min-w-0");
    pills.forEach((p) => {
      const pill = el("span", `rel-pill ${p.kind} max-w-full truncate text-[11.5px] font-medium px-2 py-0.5 rounded-full`, p.text);
      pill.title = p.text;
      wrap.append(pill);
    });
    body.append(wrap);
  }
  if (u.follower_count != null) {
    const n = Number(u.follower_count).toLocaleString(lang === "id" ? "id-ID" : "en-US");
    body.append(el("div", "mt-1 text-[12px] t2", t("followersCount", { n })));
  }

  const btn = el("a", "btn-gray shrink-0 h-8 px-4 rounded-full text-[14px] font-medium flex items-center", t("view"));
  btn.href = `https://instagram.com/${encodeURIComponent(u.username)}`;
  btn.target = "_blank";
  btn.rel = "noopener noreferrer";
  btn.setAttribute("aria-label", t("viewAria", { u: u.username }));

  c.append(avatar(u), body, btn);
  return c;
}

function filtered() {
  const q = $("searchInput").value.trim().toLowerCase().replace(/^@/, "");
  if (!q) return state.results;
  return state.results.filter((u) =>
    u.username.toLowerCase().includes(q) || (u.full_name || "").toLowerCase().includes(q));
}

function renderGrid() {
  const list = filtered();
  const frag = document.createDocumentFragment();
  list.forEach((u) => frag.append(card(u)));
  $("grid").replaceChildren(frag);
  $("noMatch").classList.toggle("hidden", !(state.results.length && !list.length));
  $("noResult").classList.toggle("hidden", state.results.length > 0);
  $("copyBtn").disabled = !list.length;
  $("copyBtn").style.opacity = list.length ? "" : ".4";
  $("exportBtn").disabled = !list.length;
  $("exportBtn").style.opacity = list.length ? "" : ".4";
}
$("searchInput").addEventListener("input", renderGrid);

// =====================================================================
// Copy
// =====================================================================
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = el("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

let copyTimer;
$("copyBtn").addEventListener("click", async () => {
  const list = filtered();
  if (!list.length) return;
  const ok = await copyText(list.map((u) => "@" + u.username).join("\n"));
  $("copyLabel").textContent = ok ? t("copied", { n: list.length }) : t("copyFail");
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => { $("copyLabel").textContent = t("copyAll"); }, 1800);
});

// =====================================================================
// Ekspor CSV
// =====================================================================
/** Sel CSV aman: kutip bila perlu, dan netralkan awalan rumus (CSV injection). */
function csvCell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function buildCsv(list) {
  const head = ["username", "full_name", "is_verified", "profile_url", "overlap_count", "found_in", "relations"];
  const rows = list.map((u) => [
    u.username,
    u.full_name || "",
    u.is_verified ? "true" : "false",
    `https://instagram.com/${u.username}`,
    u.overlap_count,
    (u.found_in || []).map((n) => "@" + n).join(" "),
    Object.entries(u.relations || {}).map(([k, v]) => `${v}:@${k}`).join(" "),
  ]);
  return "\uFEFF" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

let exportTimer;
$("exportBtn").addEventListener("click", () => {
  const list = filtered();
  if (!list.length) return;
  const blob = new Blob([buildCsv(list)], { type: "text/csv;charset=utf-8" });
  const a = el("a");
  const names = (state.lastData && Object.keys(state.lastData.cache_status || {}).join("-")) || "mutual";
  a.href = URL.createObjectURL(blob);
  a.download = `mutual-${names}-${state.mode}-${new Date().toISOString().slice(0, 10)}.csv`.slice(0, 120);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  $("exportLabel").textContent = t("csvDone");
  clearTimeout(exportTimer);
  exportTimer = setTimeout(() => { $("exportLabel").textContent = t("exportCsv"); }, 1800);
});

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const toMap = (arr) => Object.fromEntries((arr || []).map((u) => [u.pk, u]));

// =====================================================================
// Run: tarik data lewat ekstensi, cocokkan di browser
// =====================================================================
const FETCH_SHARE = 90; // penarikan data 0-90%, pencocokan 90-100%

function handleProgress(ev) {
  setProgress(ev.pct, ev.ceil);
  state.lastProgress = ev;
  $("emptyText").textContent = progressText(ev);
}

const ABORT_CODES = { RATE_LIMITED: "rate_limited", CHECKPOINT: "checkpoint", NOT_LOGGED_IN: "not_logged_in" };
const FAIL_CODES = { PRIVATE_ACCOUNT: "private", NOT_FOUND: "not_found", INVALID_USERNAME: "invalid", NO_TAB: "no_tab" };

async function run() {
  if (state.loading) return;
  if (!tosAccepted()) { showTos(); return; }
  showFormError(null);
  closeDropdown(false);

  if (chipInput.value.trim()) {
    addAccounts(chipInput.value);
    chipInput.value = "";
  }

  const names = [...new Set(state.accounts)];
  if (names.length < MIN_ACC) return showFormError({ key: "errNeed2" });
  if (names.length > MAX_ACC) return showFormError({ key: "errMax" });

  closeSettings();

  // 1) rencana: apa yang sudah ada di cache (6 jam / hasil impor HP), apa yang harus ditarik
  const limit = effectiveLimit();
  const needed = MutualMatcher.REQUIRED[state.mode];
  const plan = {};
  const fromImport = state.importRun;
  state.importRun = false;
  for (const u of names) {
    plan[u] = { cached: {}, todo: [], failCode: null };
    for (const kind of needed) {
      const hit = state.forceRefresh && !fromImport ? null : await bridge.cache.get(u, kind, limit);
      if (hit) plan[u].cached[kind] = hit; else plan[u].todo.push(kind);
    }
    // akun yang gagal ditarik bookmarklet: jangan ditarik ulang
    if (plan[u].todo.length && state.importFailed[u]) {
      plan[u].failCode = state.importFailed[u];
      plan[u].todo = [];
    }
  }
  const needsLive = names.some((u) => plan[u].todo.length);

  // 2) penarikan live butuh ekstensi; tanpa ekstensi -> tawarkan Mode HP (bookmarklet)
  if (needsLive) {
    const status = await checkBridge();
    if (status === "noext") { openBm(); return; }
    if (status !== "ok") return showFormError({ key: "errNoLogin" });
  }

  // 3) kuota harian hanya terpakai jika ada penarikan live
  if (needsLive && bridge.quota.get().remaining <= 0) {
    renderQuota();
    return showFormError({ key: "errQuota" });
  }

  // tanda gembok lama dihapus, akan diisi ulang dari hasil
  state.privateAccounts.clear();
  renderChips();

  setLoading(true);
  const t0 = performance.now();
  let session = null;
  try {
    if (needsLive) {
      bridge.quota.consume();
      renderQuota();
      session = bridge.open();
    }

    const data = {};
    const cacheStatus = {};
    const failed = [];
    const truncated = [];
    const span = FETCH_SHARE / Math.max(1, names.length * needed.length);
    let abortCode = null;

    for (let idx = 1; idx <= names.length; idx++) {
      const u = names[idx - 1];
      const base0 = (idx - 1) * needed.length;
      const end = idx * needed.length * span;
      const common = { account: u, index: idx, total: names.length };
      const p = plan[u];
      const whatOf = (kind) => (needed.length === 1 ? "data" : kind);

      if (abortCode) {
        failed.push({ username: u, code: abortCode });
        handleProgress({ type: "progress", pct: end, ceil: end, stage: "done", source: "live", what: "data", ...common });
        continue;
      }

      const rels = {};
      needed.forEach((kind) => {
        const c = p.cached[kind];
        if (c) {
          rels[kind] = toMap(c.users);
          if (c.truncated && !truncated.includes(u)) truncated.push(u);
        }
      });

      let ok = true;
      if (p.failCode) {
        ok = false;
        failed.push({ username: u, code: p.failCode });
      } else if (p.todo.length) {
        const first = p.todo[0];
        const b0 = (base0 + needed.indexOf(first)) * span;
        handleProgress({ type: "progress", pct: b0, ceil: b0 + span - 0.5, stage: "start", what: whatOf(first), ...common });
        try {
          const dataType = p.todo.length === 2 ? "both" : first;
          const res = await session.fetchUser(u, dataType, limit, (pg) => {
            const kind = needed.includes(pg.dataType) ? pg.dataType : first;
            const base = (base0 + needed.indexOf(kind)) * span;
            const est = Math.min(0.9, (pg.fetched || 0) / Math.max(1, limit));
            handleProgress({
              type: "progress", pct: base + (0.15 + 0.8 * est) * span, ceil: base + span - 0.5,
              stage: "fetch", what: whatOf(kind), ...common,
            });
          });
          p.todo.forEach((kind) => {
            const users = res[kind] || [];
            const trunc = (res.truncated || []).includes(kind);
            rels[kind] = toMap(users);
            if (trunc && !truncated.includes(u)) truncated.push(u);
            bridge.cache.set(u, kind, users, trunc, limit);
          });
        } catch (e) {
          ok = false;
          if (e.code === "BRIDGE_LOST") throw e;
          if (ABORT_CODES[e.code]) abortCode = ABORT_CODES[e.code];
          failed.push({ username: u, code: ABORT_CODES[e.code] || FAIL_CODES[e.code] || "error" });
        }
      }

      if (ok) {
        data[u] = rels;
        cacheStatus[u] = p.todo.length || fromImport ? "live" : "cache";
      }
      handleProgress({
        type: "progress", pct: end, ceil: end, stage: "done",
        source: p.todo.length ? "live" : "cache", what: whatOf(needed[needed.length - 1]), ...common,
      });
    }

    let results = [];
    let message = null;
    if (Object.keys(data).length < 2) {
      handleProgress({ type: "progress", pct: 100, ceil: 100, stage: "partial" });
      message = "notEnough";
    } else {
      handleProgress({ type: "progress", pct: FETCH_SHARE + 2, ceil: 99, stage: "match" });
      await wait(0);
      results = MutualMatcher.findMatches(data, {
        mode: state.mode,
        minOverlap: state.mode === "exclusive" ? null : Math.min(state.minOverlap, names.length),
        excludeVerified: state.excludeVerified,
        customRule: state.mode === "custom" ? state.customRule : null,
        customRules: state.mode === "custom" && state.perAccount
          ? Object.fromEntries(names.map((u) => [u, ruleFor(u)])) : null,
      });
      handleProgress({ type: "progress", pct: 100, ceil: 100, stage: "complete" });
    }

    const out = {
      results, total: results.length, mode: state.mode, cache_status: cacheStatus,
      failed, truncated, max_amount: limit, message,
    };

    out.failed.filter(isPrivateFail).forEach((f) => state.privateAccounts.add(cleanUsername(f.username)));

    setProgress(100, 100);
    $("venn").classList.add("is-done");
    await wait(reduceMotion ? 0 : 700);
    const seconds = (performance.now() - t0) / 1000;
    state.results = out.results;
    state.lastData = out;
    state.lastSeconds = seconds;
    $("searchInput").value = "";
    renderSummary(out, seconds);
    renderGrid();
    setLoading(false);
    renderChips();
    showView("result");
    $("resultView").scrollIntoView({ behavior: "smooth", block: "start" });

    pushHistory({
      accounts: names,
      mode: state.mode,
      customRule: state.customRule,
      perAccount: state.perAccount,
      customRules: state.perAccount ? Object.fromEntries(names.map((u) => [u, ruleFor(u)])) : {},
      minOverlap: state.mode === "exclusive" ? null : Math.min(state.minOverlap, names.length),
      total: out.total,
      time: Date.now(),
    });
  } catch (e) {
    setLoading(false);
    resetProgress();
    $("venn").classList.remove("is-done");
    showView(state.results.length ? "result" : "empty");
    showFormError(e.code === "BRIDGE_LOST" ? { key: "errBridgeLost" } : { raw: e.message });
  } finally {
    if (session) session.close(); // menutup tab IG yang dibuka ekstensi
    if (state.loading) setLoading(false);
    renderQuota();
  }
}

$("runBtn").addEventListener("click", run);

// =====================================================================
// Render ulang semua teks (ganti bahasa tanpa reload)
// =====================================================================
function refreshAll() {
  closeDropdown(false);
  applyStatic();
  applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  renderLangSeg();
  renderSeg();
  renderCustomRule();
  renderChips();
  $("chipHint").textContent = t("chipHint");
  $("chipHint").style.color = "";
  renderRunLabel();
  renderFormError();
  syncLimit();
  updateGearBadge();
  renderBanner();
  renderQuota();
  renderGuide();
  if ($("settingsPop").classList.contains("open")) renderHistory();
  if (state.loading && state.lastProgress) $("emptyText").textContent = progressText(state.lastProgress);
  if (state.lastData) {
    renderSummary(state.lastData, state.lastSeconds);
    renderGrid();
  }
  $("copyLabel").textContent = t("copyAll");
  $("exportLabel").textContent = t("exportCsv");
}

// =====================================================================
// Init
// =====================================================================
loadLimit();
refreshAll();
applyRegion();
if (!tosAccepted()) showTos(); else checkBridge();
