/* =====================================================================
   MyTube — clone di YouTube senza pubblicità
   ---------------------------------------------------------------------
   CONFIGurazione: inserisci qui le tue chiavi (vedi README.md).
   - API_KEY   : chiave YouTube Data API v3 (Google Cloud Console)
   - CLIENT_ID : OAuth client ID per l'accesso con account Google
   Se sono vuote, l'app funziona comunque con una selezione demo.
   ===================================================================== */
const CONFIG = {
  API_KEY: "AIzaSyBJqQtQWJr5nDmeh0Ee5NscSABnXBmsAw8",
  CLIENT_ID: "790128769668-ut5qva6gqin19pof4588aa8l2c6f8fo0.apps.googleusercontent.com",
};

/* ---------- Dati demo (funzionano senza API key) ---------- */
const DEMO_VIDEOS = [
  { id: "dQw4w9WgXcQ", title: "Rick Astley — Never Gonna Give You Up", channel: "Rick Astley", views: "1,7 mld", when: "15 anni fa", duration: "3:33" },
  { id: "9bZkp7q19f0", title: "PSY — Gangnam Style", channel: "PSY", views: "5,3 mld", when: "13 anni fa", duration: "4:13" },
  { id: "kJQP7kiw5Fk", title: "Luis Fonsi — Despacito ft. Daddy Yankee", channel: "Luis Fonsi", views: "8,7 mld", when: "9 anni fa", duration: "4:42" },
  { id: "JGwWNGJdvx8", title: "Ed Sheeran — Shape of You", channel: "Ed Sheeran", views: "6,4 mld", when: "9 anni fa", duration: "4:24" },
  { id: "RgKAFK5djSk", title: "Wiz Khalifa — See You Again ft. Charlie Puth", channel: "Wiz Khalifa", views: "6,2 mld", when: "10 anni fa", duration: "3:58" },
  { id: "OPf0YbXqDm0", title: "Mark Ronson — Uptown Funk ft. Bruno Mars", channel: "Mark Ronson", views: "5,4 mld", when: "11 anni fa", duration: "4:31" },
  { id: "hT_nvWreIhg", title: "OneRepublic — Good Life", channel: "OneRepublic", views: "1,2 mld", when: "14 anni fa", duration: "4:41" },
  { id: "fJ9rUzIMcZQ", title: "Queen — Bohemian Rhapsody (Official Video)", channel: "Queen Official", views: "2,1 mld", when: "16 anni fa", duration: "5:59" },
  { id: "e-ORhEE9VVg", title: "Taylor Swift — Blank Space", channel: "Taylor Swift", views: "3,5 mld", when: "11 anni fa", duration: "4:32" },
  { id: "CevxZvSJLk8", title: "Katy Perry — Roar", channel: "Katy Perry", views: "4,1 mld", when: "12 anni fa", duration: "4:30" },
  { id: "YQHsXMglC9A", title: "Adele — Hello", channel: "Adele", views: "3,4 mld", when: "10 anni fa", duration: "6:07" },
  { id: "nfWlot6h_JM", title: "Taylor Swift — Shake It Off", channel: "Taylor Swift", views: "3,4 mld", when: "11 anni fa", duration: "4:31" },
  { id: "uelHwf8o7_U", title: "Love Is in the Air — John Paul Young", channel: "John Paul Young", views: "240 mln", when: "15 anni fa", duration: "3:56" },
  { id: "450p7goxZqg", title: "John Summit — Where You Are", channel: "John Summit", views: "180 mln", when: "2 anni fa", duration: "3:26" },
  { id: "5qap5aO4i9A", title: "lofi hip hop radio — beats to relax/study to", channel: "Lofi Girl", views: "in diretta", when: "—", duration: "LIVE" },
  { id: "jfKfPfyJRdk", title: "lofi hip hop radio 📚 — beats to relax/study to", channel: "Lofi Girl", views: "in diretta", when: "—", duration: "LIVE" },
  { id: "xvZqHgF55uI", title: "Il mio video di prova — Come funziona MyTube", channel: "Canale Demo", views: "10 mln", when: "1 anno fa", duration: "2:15" },
  { id: "ZZ5LpwO-An4", title: "Afrojack, Sparksee — Tenfold", channel: "Afrojack", views: "300 mln", when: "12 anni fa", duration: "5:39" },
];

const DEMO_CHANNEL_EMOJI = ["🎵", "🎬", "🎮", "📺", "🎧", "🎤", "🏆", "🚀"];

const CHIPS = ["Tutto", "Musica", "Live", "Gaming", "News", "Sport", "Film", "Podcast", "Cucina", "Viaggi", "Tecnologia"];

/* ---------- Stato ---------- */
const state = {
  videos: DEMO_VIDEOS,
  currentChip: "Tutto",
  user: null,
  history: JSON.parse(localStorage.getItem("mytube_history") || "[]"),
  accessToken: sessionStorage.getItem("mytube_token") || null,
  channels: null,
};

// Iscrizioni in cache (valide 24h) per mostrarle subito anche senza login
try {
  const cached = JSON.parse(localStorage.getItem("mytube_channels") || "null");
  if (cached && Date.now() - cached.ts < 86400000) state.channels = cached.channels;
} catch { /* cache corrotta */ }

/* ---------- Helper DOM ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
}

function toast(msg) {
  $$(".toast").forEach(t => t.remove());
  const t = el("div", "toast", msg);
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2500);
}

function thumb(id, quality = "hqdefault") {
  return `https://i.ytimg.com/vi/${id}/${quality}.jpg`;
}

/* ---------- YouTube Data API ---------- */
const apiEnabled = () => CONFIG.API_KEY.trim().length > 0;

async function apiFetch(path, parts = "snippet,contentDetails,statistics", max = 24) {
  const sep = path.includes("?") ? "&" : "?";
  const url = `https://www.googleapis.com/youtube/v3/${path}${sep}key=${CONFIG.API_KEY}&part=${parts}&maxResults=${max}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("API " + res.status);
  return res.json();
}

/* ---------- Rendering griglia ---------- */
function videoCard(v, compact = false) {
  const card = el("div", "card");
  card.innerHTML = `
    <div class="card-thumb">
      <img src="${thumb(v.id)}" alt="" loading="lazy" />
      ${v.duration ? `<span class="card-duration">${v.duration}</span>` : ""}
    </div>
    <div class="card-info">
      <div class="card-avatar">${DEMO_CHANNEL_EMOJI[v.id.charCodeAt(0) % DEMO_CHANNEL_EMOJI.length]}</div>
      <div>
        <div class="card-title">${v.title}</div>
        <div class="card-channel">${v.channel || ""}</div>
        <div class="card-meta">${[v.views, v.when].filter(Boolean).join(" • ")}</div>
      </div>
    </div>`;
  card.addEventListener("click", () => openVideo(v));
  return card;
}

function renderGrid(list) {
  const grid = $("#videoGrid");
  grid.innerHTML = "";
  $("#emptyMsg").hidden = list.length > 0;
  list.forEach(v => grid.appendChild(videoCard(v)));
}

/* ---------- Viste ---------- */
function showList(view) {
  $("#viewList").hidden = false;
  $("#viewWatch").hidden = true;
  $("#player").src = "";
  document.body.classList.remove("searching");
  $("#channelHeader").hidden = view !== "channel";
  $("#recSection").hidden = view !== "home";
  $("#chips").hidden = (view === "channel" || view === "subscriptions");
  $("#videoGrid").style.gridTemplateColumns = "";
  $$(".side-link, .bnav-item").forEach(a =>
    a.classList.toggle("active", a.dataset.view === view || (view === "search" && a.id === "bnavSearch")));
}

async function openVideo(v) {
  state.history = [v.id, ...state.history.filter(id => id !== v.id)].slice(0, 30);
  localStorage.setItem("mytube_history", JSON.stringify(state.history));

  $("#viewList").hidden = true;
  $("#viewWatch").hidden = false;
  window.scrollTo(0, 0);

  setPlayer(v.id);
  state.current = v;

  $("#watchTitle").textContent = v.title;
  $("#watchChannel").innerHTML = `<b>${v.channel || "Canale"}</b><br>${[v.views, v.when].filter(Boolean).join(" • ")}`;
  $("#likeCount").textContent = v.likes || "∞";

  // Correlati: altri video della lista
  const rel = $("#relatedGrid");
  rel.innerHTML = "";
  state.videos.filter(x => x.id !== v.id).slice(0, 8).forEach(x => rel.appendChild(videoCard(x, true)));
}

/* Player con/senza pubblicità (default: senza) */
const AD_FREE_HOSTS = [
  "https://invidious.tiekoetter.com",
  "https://invidious.f5.si",
  "https://yt.chocolatemoo53.com",
];
const YT_OFFICIAL = "https://www.youtube-nocookie.com/embed/";

function playerMode() {
  const m = localStorage.getItem("mytube_player_v2");
  if (["yt", "af0", "af1", "af2"].includes(m)) return m;
  // Default: player ufficiale YouTube — con Brave/uBlock Origin è già
  // senza pubblicità ed è il più affidabile. I server "No pub" restano
  // un click lontano per i browser senza estensioni (es. Safari iPhone).
  return "yt";
}

function setPlayer(id) {
  const mode = playerMode();
  const toggle = $("#playerToggle");
  if (mode === "yt") {
    const params = new URLSearchParams({ autoplay: "1", rel: "0", modestbranding: "1", playsinline: "1" });
    $("#player").src = `${YT_OFFICIAL}${id}?${params}`;
    toggle.textContent = "▶ YouTube";
    toggle.title = "Player ufficiale YouTube (clicca per tornare senza pubblicità)";
  } else {
    const idx = Number(mode.slice(2)); // af0 -> 0, af1 -> 1, af2 -> 2
    const host = AD_FREE_HOSTS[idx];
    $("#player").src = `${host}/embed/${id}?autoplay=1&rel=0`;
    toggle.textContent = idx === 0 ? "🚫 No pub ✓" : `🚫 No pub ${idx + 1} ✓`;
    toggle.title = "Player senza pubblicità (clicca per cambiare)";
  }
}

async function loadHome(chip = "Tutto") {
  state.currentChip = chip;
  renderChips();
  showList("home");
  $("#loading").hidden = false;

  if (apiEnabled()) {
    try {
      const q = chip === "Tutto" ? "most popular music" : chip;
      const path = chip === "Tutto"
        ? `videos?chart=mostPopular&regionCode=IT`
        : `search?type=video&q=${encodeURIComponent(q)}`;
      const data = await apiFetch(path, path.startsWith("search") ? "snippet" : undefined);
      state.videos = (data.items || []).map(parseApiVideo);
    } catch (e) {
      console.warn("API non disponibile, uso demo:", e);
    }
  }

  let list = state.videos;
  if (chip === "Musica") list = list.filter(v => /music|song|ft\.|—|video|official/i.test(v.title)) || list;
  renderGrid(list);
  $("#loading").hidden = true;
  renderRecRow();
}

function parseApiVideo(item) {
  const s = item.snippet;
  return {
    id: item.id.videoId || item.id,
    title: s.title,
    channel: s.channelTitle,
    views: item.statistics?.viewCount ? Number(item.statistics.viewCount).toLocaleString("it-IT") + " visualizzazioni" : "",
    when: s.publishedAt ? timeAgo(s.publishedAt) : "",
    duration: isoDuration(item.contentDetails?.duration),
  };
}

function isoDuration(iso) {
  if (!iso) return "";
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return "";
  const [, h, min, s] = m;
  return h ? `${h}:${(min||"0").padStart(2,"0")}:${(s||"0").padStart(2,"0")}`
           : `${min||"0"}:${(s||"0").padStart(2,"0")}`;
}

function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso)) / 1000;
  const units = [["anno", 31536000], ["mesi", 2592000], ["giorni", 86400], ["ore", 3600], ["minuti", 60]];
  for (const [name, secs] of units) {
    const n = Math.floor(diff / secs);
    if (n >= 1) return `${n} ${name}${n > 1 ? "i" : ""} fa`;
  }
  return "da poco";
}

function renderChips() {
  const box = $("#chips");
  box.innerHTML = "";
  CHIPS.forEach(c => {
    const chip = el("button", "chip" + (c === state.currentChip ? " active" : ""), c);
    chip.addEventListener("click", () => loadHome(c));
    box.appendChild(chip);
  });
}

/* ---------- Ricerca ---------- */
async function doSearch(query) {
  if (!query.trim()) return;
  showList("search");
  $("#loading").hidden = false;

  if (apiEnabled()) {
    try {
      const data = await apiFetch(`search?type=video&q=${encodeURIComponent(query)}`, "snippet");
      state.videos = (data.items || []).map(parseApiVideo);
    } catch (e) { console.warn(e); }
  } else {
    const q = query.toLowerCase();
    state.videos = DEMO_VIDEOS.filter(v =>
      v.title.toLowerCase().includes(q) || (v.channel || "").toLowerCase().includes(q));
  }
  renderGrid(state.videos);
  $("#loading").hidden = true;
}

/* ---------- Login con Google ---------- */
function initGoogle() {
  if (!CONFIG.CLIENT_ID) return;
  const s = document.createElement("script");
  s.src = "https://accounts.google.com/gsi/client";
  s.onload = () => {
    window.google.accounts.id.initialize({
      client_id: CONFIG.CLIENT_ID,
      callback: onGoogleSignIn,
      auto_select: false,
    });
    window.google.accounts.id.renderButton($("#loginBtn"), { theme: "filled_blue", size: "medium" });
    // Token client per leggere le ISCRIZIONI (scope youtube.readonly)
    window.tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CONFIG.CLIENT_ID,
      scope: "https://www.googleapis.com/auth/youtube.readonly",
      callback: (resp) => {
        if (resp.access_token) {
          state.accessToken = resp.access_token;
          sessionStorage.setItem("mytube_token", resp.access_token);
          loadSubscriptions();
        }
      },
    });
  };
  document.head.appendChild(s);
}

function onGoogleSignIn(response) {
  try {
    const payload = JSON.parse(atob(response.credential.split(".")[1]));
    state.user = { name: payload.name, picture: payload.picture };
  } catch { state.user = { name: "Tu", picture: "" }; }
  updateUserUI();
  toast(`Ciao ${state.user.name}! 👋`);

  // Iscrizioni reali dal canale YouTube
  if (state.channels) { renderSideChannels(); renderRecRow(); }
  if (window.tokenClient) {
    if (state.accessToken) loadSubscriptions();
    else window.tokenClient.requestToken(); // chiede il consenso (una sola volta)
  }
}

function fakeLogin() {
  state.user = { name: "Francesco", picture: "" };
  updateUserUI();
  toast("Accesso demo effettuato ✨");
}

function updateUserUI() {
  const loginBtn = $("#loginBtn");
  if (CONFIG.CLIENT_ID) { loginBtn.style.display = "none"; }
  if (state.user) {
    loginBtn.hidden = true;
    const av = $("#userAvatar");
    av.hidden = false;
    if (state.user.picture) av.src = state.user.picture;
    else { av.src = ""; av.alt = state.user.name; av.style.cssText = "background:#7abaff;color:#0f0f0f;display:grid;place-items:center;font-weight:700;"; av.textContent = state.user.name[0]; }

    // Iscrizioni nella sidebar: vere se disponibili, demo come riserva
    const box = $("#sideChannels");
    if (state.channels?.length) {
      renderSideChannels();
    } else {
      box.innerHTML = "";
      ["Lofi Girl", "Queen Official", "Ed Sheeran", "Luis Fonsi"].forEach(c => {
        const a = el("a", "side-channel", `<img src="${thumb(DEMO_VIDEOS.find(v=>v.channel===c)?.id || "dQw4w9WgXcQ")}" alt="" /><span>${c}</span>`);
        a.href = "#/";
        box.appendChild(a);
      });
    }
  }
}

/* ---------- Iscrizioni reali (dal canale YouTube dell'utente) ---------- */
async function loadSubscriptions() {
  if (!state.accessToken) return;
  try {
    const r = await fetch("https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&maxResults=50",
      { headers: { Authorization: "Bearer " + state.accessToken } });
    if (r.status === 401) {
      state.accessToken = null;
      sessionStorage.removeItem("mytube_token");
      return;
    }
    if (!r.ok) throw new Error("subs " + r.status);
    const data = await r.json();
    const subs = (data.items || []).map(i => ({
      id: i.snippet.resourceId.channelId,
      title: i.snippet.title,
    }));

    // Avatar dei canali
    let thumbs = {};
    if (subs.length) {
      const ids = subs.map(s => s.id).join(",");
      const r2 = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${ids}&key=${CONFIG.API_KEY}`);
      if (r2.ok) {
        const d2 = await r2.json();
        (d2.items || []).forEach(c => { thumbs[c.id] = c.snippet.thumbnails?.default?.url; });
      }
    }
    state.channels = subs.map(s => ({ ...s, thumb: thumbs[s.id] }));
    localStorage.setItem("mytube_channels", JSON.stringify({ ts: Date.now(), channels: state.channels }));
    localStorage.removeItem("mytube_rec"); // ricachea i raccomandati

    renderSideChannels();
    renderRecRow();
    if (location.hash === "#subscriptions") renderSubscriptionsView();
    if (state.channels.length) toast(`📺 ${state.channels.length} canali iscritti caricati!`);
  } catch (e) {
    console.warn("iscrizioni:", e);
  }
}

function renderSideChannels() {
  const box = $("#sideChannels");
  if (!state.channels?.length) return;
  box.innerHTML = "";
  state.channels.slice(0, 25).forEach(ch => {
    const a = el("a", "side-channel",
      `${ch.thumb ? `<img src="${ch.thumb}" alt="" />` : `<span style="font-size:20px">📺</span>`}<span>${ch.title}</span>`);
    a.href = "#/channel/" + ch.id;
    box.appendChild(a);
  });
}

function channelCard(ch) {
  const c = el("div", "channel-card",
    `${ch.thumb ? `<img src="${ch.thumb}" alt="" />` : `<div class="avatar-fallback">📺</div>`}
     <div class="name">${ch.title}</div>`);
  c.addEventListener("click", () => { location.hash = "#/channel/" + ch.id; });
  return c;
}

function renderSubscriptionsView() {
  showList("subscriptions");
  const grid = $("#videoGrid");
  grid.innerHTML = "";
  if (state.channels?.length) {
    $("#emptyMsg").hidden = true;
    grid.style.gridTemplateColumns = "repeat(auto-fill, minmax(150px, 1fr))";
    state.channels.forEach(ch => grid.appendChild(channelCard(ch)));
  } else {
    $("#emptyMsg").hidden = false;
    $("#emptyMsg").textContent = state.user
      ? "Caricamento iscritti… (se vedi questo, riprova ad accedere)"
      : "Accedi con Google per vedere i tuoi canali iscritti 📺";
    grid.style.gridTemplateColumns = "";
  }
}

async function showChannel(chId) {
  showList("channel");
  const ch = state.channels?.find(c => c.id === chId);
  $("#channelHeader").textContent = "📺 " + (ch?.title || "Canale");
  $("#loading").hidden = false;
  try {
    const data = await apiFetch(`search?type=video&channelId=${chId}&order=date`, "snippet");
    state.videos = (data.items || []).map(parseApiVideo);
  } catch (e) {
    console.warn("canale:", e);
  }
  renderGrid(state.videos);
  $("#loading").hidden = true;
}

/* ---------- Raccomandati in home (video dai tuoi canali) ---------- */
async function renderRecRow() {
  const sec = $("#recSection"), row = $("#recRow");
  if (!state.channels?.length) { sec.hidden = true; return; }

  const cachedRec = JSON.parse(localStorage.getItem("mytube_rec") || "null");
  if (cachedRec && Date.now() - cachedRec.ts < 3600000) {
    fillRecRow(cachedRec.items);
    sec.hidden = false;
    return;
  }

  sec.hidden = false;
  row.innerHTML = '<div class="loading">Carico i video dai tuoi canali…</div>';
  const items = [];
  try {
    for (const ch of state.channels.slice(0, 6)) {
      const data = await apiFetch(`search?type=video&channelId=${ch.id}&order=date`, "snippet", 3);
      (data.items || []).forEach(i => items.push({
        id: i.id.videoId,
        title: i.snippet.title,
        channel: i.snippet.channelTitle,
        when: timeAgo(i.snippet.publishedAt),
      }));
      if (items.length >= 12) break;
    }
  } catch (e) { console.warn("rec:", e); }
  localStorage.setItem("mytube_rec", JSON.stringify({ ts: Date.now(), items }));
  fillRecRow(items);
}

function fillRecRow(items) {
  const row = $("#recRow");
  row.innerHTML = "";
  items.slice(0, 12).forEach(v => row.appendChild(videoCard(v)));
}

/* ---------- Router hash ---------- */
function route() {
  const hash = location.hash;
  if (hash.startsWith("#/watch/")) {
    const id = hash.split("/")[2];
    const v = state.videos.find(x => x.id === id) || DEMO_VIDEOS.find(x => x.id === id);
    if (v) openVideo(v);
    return;
  }
  if (hash.startsWith("#/channel/")) {
    showChannel(hash.split("/")[2]);
    return;
  }
  switch (hash) {
    case "#trending": showList("trending"); renderChips(); renderGrid([...DEMO_VIDEOS].sort(() => Math.random() - .5)); break;
    case "#subscriptions": renderSubscriptionsView(); break;
    case "#history":
      showList("history"); renderChips();
      const hist = state.history.map(id => DEMO_VIDEOS.find(v => v.id === id)).filter(Boolean);
      renderGrid(hist.length ? hist : DEMO_VIDEOS);
      if (!hist.length) toast("Cronologia vuota: guarda qualche video!");
      break;
    case "#search":
      document.body.classList.add("searching");
      showList("search");
      $("#searchInput").focus();
      break;
    default:
      loadHome(state.currentChip);
  }
}

/* ---------- Eventi ---------- */
function bindEvents() {
  $("#menuBtn").addEventListener("click", () => {
    $("#sidebar").classList.toggle("open");
    document.body.classList.toggle("sidebar-hidden");
  });

  $("#searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("#searchInput").value;
    document.body.classList.remove("searching");
    doSearch(q);
  });

  $("#bnavSearch").addEventListener("click", () => {
    document.body.classList.add("searching");
  });

  $("#loginBtn").addEventListener("click", () => {
    if (CONFIG.CLIENT_ID) window.google?.accounts.id.prompt();
    else fakeLogin();
  });

  $("#playerToggle").addEventListener("click", () => {
    const order = ["af0", "af1", "af2", "yt"];
    const next = order[(order.indexOf(playerMode()) + 1) % order.length];
    localStorage.setItem("mytube_player_v2", next);
    if (state.current) setPlayer(state.current.id);
    toast(next === "yt" ? "▶ Player ufficiale YouTube" : "🚫 Player senza pubblicità");
  });
  $("#likeBtn").addEventListener("click", () => toast("Mi piace! 👍"));
  $("#shareBtn").addEventListener("click", () => {
    const url = location.href;
    navigator.share ? navigator.share({ title: "MyTube", url }) :
      (navigator.clipboard?.writeText(url), toast("Link copiato! 🔗"));
  });
  $("#saveBtn").addEventListener("click", () => toast("Salvato in «Video da vedere più tardi»"));

  window.addEventListener("hashchange", route);
}

/* ---------- Avvio ---------- */
bindEvents();
initGoogle();
if (state.channels) renderSideChannels();
route();