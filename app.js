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

const CHIPS = ["Tutto", "Musica", "Live", "Gaming", "News", "Sport", "Film", "Podcast", "Cucina", "Viaggi", "Tecnologia"];

/* ---------- Stato ---------- */
const state = {
  videos: DEMO_VIDEOS,
  popularVideos: DEMO_VIDEOS,
  recommendations: [],
  view: null,
  currentChip: "Tutto",
  user: null,
  history: JSON.parse(localStorage.getItem("mytube_history") || "[]"),
  accessToken: null,
  channels: null,
};
let homeRequest = 0;
let tokenClient;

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
  const t = el("div", "toast");
  t.textContent = msg;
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
function videoCard(v, eager = false) {
  const card = el("button", "card");
  card.type = "button";
  card.innerHTML = `
    <span class="card-thumb">
      <img src="${thumb(v.id)}" alt="" loading="${eager ? "eager" : "lazy"}" />
      ${v.duration ? `<span class="card-duration">${v.duration}</span>` : ""}
    </span>
    <span class="card-info">
      <span class="card-title">${esc(v.title)}</span>
      <span class="card-channel">${esc(v.channel || "")}</span>
      <span class="card-meta">${[esc(v.views), esc(v.when)].filter(Boolean).join(" • ")}</span>
    </span>`;
  card.addEventListener("click", () => openVideo(v));
  return card;
}

function renderGrid(list) {
  const grid = $("#videoGrid");
  grid.innerHTML = "";
  const empty = $("#emptyMsg");
  empty.hidden = list.length > 0;
  empty.textContent = "Nessun video trovato.";
  list.forEach(v => grid.appendChild(videoCard(v)));
}

/* ---------- Viste ---------- */
function showList(view) {
  state.view = view;
  $("#viewList").hidden = false;
  $("#viewWatch").hidden = true;
  $("#player").src = "";
  $("#loading").hidden = true;
  document.body.classList.remove("searching");
  $("#channelHeader").hidden = view !== "channel";
  $("#recSection").hidden = view !== "home";
  $("#exploreTitle").hidden = view !== "home";
  $("#chips").hidden = (view === "channel" || view === "subscriptions");
  $("#videoGrid").style.gridTemplateColumns = "";
  $$(".side-link, .bnav-item").forEach(a =>
    a.classList.toggle("active", a.dataset.view === view || (view === "search" && a.id === "bnavSearch")));
}

async function openVideo(v) {
  state.view = "watch";
  // Cronologia con oggetto completo (serve per la tab "Guardati")
  const entry = { id: v.id, title: v.title, channel: v.channel, when: v.when };
  state.history = [entry, ...state.history.filter(h => (h.id || h) !== v.id)].slice(0, 30);
  localStorage.setItem("mytube_history", JSON.stringify(state.history));

  $("#viewList").hidden = true;
  $("#viewWatch").hidden = false;
  window.scrollTo(0, 0);

  setPlayer(v.id);
  state.current = v;

  $("#watchTitle").textContent = v.title;
  $("#likeCount").textContent = v.likes || "∞";
  $("#descMeta").textContent = [v.views, v.when].filter(Boolean).join(" • ");
  $("#descText").textContent = v.description || "🎬 Video da YouTube — guardalo su MyTube, senza pubblicità!";
  $("#descBox").classList.remove("open");
  $("#descMore").textContent = "… altro";
  const sub = $("#subBtn");
  sub.classList.remove("on"); sub.textContent = "Iscriviti";

  renderChannelRow(v);
  loadComments(v.id, "relevance");
  renderRelatedTab("rel", v);
}

/* ---------- Riga canale (avatar + iscritti) ---------- */
async function renderChannelRow(v) {
  const av = $("#chAvatar"), name = $("#chName"), subs = $("#chSubs");
  name.textContent = v.channel || "Canale";
  subs.textContent = "";
  av.hidden = true; av.removeAttribute("src");
  if (v.channelId && apiEnabled()) {
    try {
      const d = await apiFetch(`channels?id=${v.channelId}`, "snippet,statistics", 1);
      const c = d.items && d.items[0];
      if (c) {
        name.textContent = c.snippet.title;
        const n = Number(c.statistics && c.statistics.subscriberCount);
        if (n) subs.textContent = new Intl.NumberFormat("it-IT", { notation: "compact", maximumFractionDigits: 1 }).format(n) + " iscritti";
        const t = c.snippet.thumbnails && c.snippet.thumbnails.default;
        if (t && t.url) { av.src = t.url; av.hidden = false; }
      }
    } catch (e) { console.warn("canale:", e); }
  }
}

/* ---------- Commenti ---------- */
async function loadComments(videoId, order) {
  const list = $("#commentsList"), count = $("#commentsCount");
  count.textContent = "";
  list.innerHTML = '<div class="loading">Commenti…</div>';
  if (!apiEnabled()) { list.innerHTML = ""; return; }
  try {
    const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${videoId}&order=${order}&maxResults=20&key=${CONFIG.API_KEY}`;
    const r = await fetch(url);
    const d = await r.json();
    count.textContent = (d.pageInfo && d.pageInfo.totalResults ? d.pageInfo.totalResults : 0).toLocaleString("it-IT") + " commenti";
    list.innerHTML = "";
    (d.items || []).forEach(it => {
      const s = it.snippet.topLevelComment.snippet;
      const c = el("div", "comment");
      const avatar = s.authorThumbnailUrl
        ? `<img src="${s.authorThumbnailUrl}" alt="" loading="lazy" />`
        : `<img src="" alt="" style="background:#1c62b9" onerror="this.style.visibility='hidden'" />`;
      c.innerHTML = `${avatar}<div class="c-body">
        <div class="c-top"><b>${s.authorDisplayName}</b><span>${timeAgo(s.publishedAt)}</span></div>
        <div class="c-text">${(s.textOriginal || s.text || "").slice(0, 700)}</div>
        <div class="c-like">👍 ${Number(s.likeCount || 0).toLocaleString("it-IT")}</div>
      </div>`;
      list.appendChild(c);
    });
    if (!(d.items || []).length) list.innerHTML = '<div class="empty-msg">Nessun commento per questo video. 😴</div>';
  } catch (e) {
    console.warn("commenti:", e);
    list.innerHTML = "";
  }
}

/* ---------- Tab correlati ---------- */
const relCache = {};

async function renderRelatedTab(tab, v) {
  $$(".rel-tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  const grid = $("#relatedGrid");
  const key = v.id + ":" + tab;
  if (relCache[key]) { fillRelated(relCache[key]); return; }

  grid.innerHTML = '<div class="loading">Caricamento…</div>';
  let items = [];
  try {
    if (tab === "foryou") {
      const d = await apiFetch(`videos?chart=mostPopular&regionCode=IT`);
      items = (d.items || []).map(parseApiVideo);
    } else if (tab === "uploads" && v.channelId) {
      const d = await apiFetch(`search?type=video&channelId=${v.channelId}&order=date`, "snippet");
      items = (d.items || []).map(parseApiVideo).filter(x => x.id !== v.id);
    } else if (tab === "watched") {
      items = state.history
        .map(h => (h.id ? h : Object.assign({ id: h }, DEMO_VIDEOS.find(x => x.id === h) || {})))
        .filter(x => x.id && x.id !== v.id && x.title)
        .slice(0, 12);
    } else { // "rel": prima dal canale del video, poi popolarità
      if (v.channelId) {
        const d = await apiFetch(`search?type=video&channelId=${v.channelId}&order=date`, "snippet");
        items = (d.items || []).map(parseApiVideo).filter(x => x.id !== v.id).slice(0, 8);
      }
      if (items.length < 8) {
        const d2 = await apiFetch(`videos?chart=mostPopular&regionCode=IT`);
        const pop = (d2.items || []).map(parseApiVideo)
          .filter(x => x.id !== v.id && !items.some(i => i.id === x.id));
        items = items.concat(pop).slice(0, 12);
      }
    }
  } catch (e) { console.warn("correlati:", e); }
  relCache[key] = items;
  fillRelated(items);
}

function fillRelated(items) {
  const grid = $("#relatedGrid");
  const un = $("#upNext");
  grid.innerHTML = "";
  if (items.length) {
    un.hidden = false;
    un.innerHTML = `Avanti: <b>${esc(items[0].title)}</b>`;
    un.onclick = () => openVideo(items[0]);
    items.slice(1, 15).forEach(x => grid.appendChild(relatedCard(x)));
  } else {
    un.hidden = true;
    grid.innerHTML = '<div class="empty-msg">Niente qui per ora. 😕</div>';
  }
}

function relatedCard(v) {
  const it = el("div", "related-item");
  it.innerHTML = `
    <div class="card-thumb">
      <img src="${thumb(v.id)}" alt="" loading="lazy" />
      ${v.duration ? `<span class="card-duration">${v.duration}</span>` : ""}
    </div>
    <div style="min-width:0">
      <div class="card-title">${esc(v.title)}</div>
      <div class="card-channel">${esc(v.channel || "")}</div>
      <div class="card-meta">${[esc(v.views), esc(v.when)].filter(Boolean).join(" • ")}</div>
    </div>`;
  it.addEventListener("click", () => openVideo(v));
  return it;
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
  const request = ++homeRequest;
  state.currentChip = chip;
  renderChips();
  showList("home");
  renderRecRow();
  $("#loading").hidden = false;

  let list = chip === "Tutto" ? state.popularVideos : DEMO_VIDEOS;
  if (apiEnabled()) {
    try {
      const path = chip === "Tutto"
        ? `videos?chart=mostPopular&regionCode=IT`
        : `search?type=video&q=${encodeURIComponent(chip)}`;
      const data = await apiFetch(path, path.startsWith("search") ? "snippet" : undefined);
      const videos = (data.items || []).map(parseApiVideo);
      if (chip !== "Tutto" || videos.length) list = videos;
    } catch (e) {
      console.warn("API non disponibile, uso demo:", e);
    }
  }

  if (request !== homeRequest || state.view !== "home") return;
  if (chip === "Musica") list = list.filter(v => /music|song|ft\.|—|video|official/i.test(v.title));
  state.videos = list;
  if (chip === "Tutto") {
    state.popularVideos = list;
    renderRecRow();
  } else {
    renderGrid(list);
  }
  $("#loading").hidden = true;
}

function parseApiVideo(item) {
  const s = item.snippet;
  return {
    id: item.id.videoId || item.id,
    title: s.title,
    channel: s.channelTitle,
    channelId: s.channelId,
    description: s.description,
    views: item.statistics?.viewCount ? Number(item.statistics.viewCount).toLocaleString("it-IT") + " visualizzazioni" : "",
    when: s.publishedAt ? timeAgo(s.publishedAt) : "",
    duration: isoDuration(item.contentDetails?.duration),
    likes: item.statistics?.likeCount ? Number(item.statistics.likeCount).toLocaleString("it-IT") : "",
  };
}

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s == null ? "" : String(s);
  return d.innerHTML;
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
    chip.type = "button";
    chip.setAttribute("aria-pressed", String(c === state.currentChip));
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
    window.google.accounts.id.renderButton($("#googleSignIn"), {
      theme: "filled_black", size: "medium", shape: "pill", text: "signin", locale: "it",
    });
    $("#loginBtn").hidden = true;
    $("#googleSignIn").hidden = Boolean(state.user);
  };
  document.head.appendChild(s);
}

function onGoogleSignIn(response) {
  let payload;
  try {
    const encoded = response.credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
    payload = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    toast("Accesso Google non riuscito. Riprova.");
    return;
  }
  const accountId = payload.sub;
  if (!accountId) return;
  if (state.user?.id !== accountId) {
    state.channels = null;
    state.recommendations = [];
  }
  state.user = { id: accountId, name: payload.name || "Tu", picture: payload.picture };
  state.accessToken = sessionStorage.getItem("mytube_token_user") === accountId
    ? sessionStorage.getItem("mytube_token") : null;
  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: CONFIG.CLIENT_ID,
    scope: "https://www.googleapis.com/auth/youtube.readonly",
    login_hint: accountId,
    callback: (response) => {
      if (!response.access_token || state.user?.id !== accountId) return;
      state.accessToken = response.access_token;
      sessionStorage.setItem("mytube_token", state.accessToken);
      sessionStorage.setItem("mytube_token_user", accountId);
      renderRecRow();
      loadSubscriptions();
    },
  });
  updateUserUI();
  toast(`Ciao ${state.user.name}! 👋`);

  if (state.view !== "home") location.hash = "#/";
  renderRecRow();
  if (state.accessToken) loadSubscriptions();
  else requestYouTubeAccess();
}

function requestYouTubeAccess() {
  tokenClient?.requestAccessToken();
}

function fakeLogin() {
  state.user = { name: "Francesco", picture: "" };
  updateUserUI();
  toast("Accesso demo effettuato ✨");
}

function updateUserUI() {
  $("#loginBtn").hidden = true;
  $("#googleSignIn").hidden = true;
  const avatar = $("#userAvatar");
  avatar.hidden = false;
  avatar.setAttribute("aria-label", state.user.name);
  avatar.title = state.user.name;
  avatar.textContent = state.user.name[0];
  if (state.user.picture) {
    const img = el("img");
    img.src = state.user.picture;
    img.alt = "";
    avatar.replaceChildren(img);
  }
  renderSideChannels();
}

/* ---------- Iscrizioni reali (dal canale YouTube dell'utente) ---------- */
async function loadSubscriptions() {
  const token = state.accessToken;
  if (!token) return;
  const headers = { Authorization: "Bearer " + token };
  try {
    const r = await fetch("https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&maxResults=50",
      { headers });
    if (token !== state.accessToken) return;
    if (r.status === 401) {
      state.accessToken = null;
      state.channels = null;
      state.recommendations = [];
      sessionStorage.removeItem("mytube_token");
      sessionStorage.removeItem("mytube_token_user");
      renderSideChannels();
      renderRecRow();
      return;
    }
    if (!r.ok) throw new Error("subs " + r.status);
    const data = await r.json();
    const subs = (data.items || []).map(i => ({
      id: i.snippet.resourceId.channelId,
      title: i.snippet.title,
      thumb: i.snippet.thumbnails?.default?.url,
    }));
    if (token !== state.accessToken) return;
    state.channels = subs;
    localStorage.setItem("mytube_channels", JSON.stringify({ ts: Date.now(), channels: state.channels }));

    renderSideChannels();
    if (location.hash === "#subscriptions") renderSubscriptionsView();
    if (state.channels.length) toast(`📺 ${state.channels.length} canali iscritti caricati!`);
    await loadRecommendations(subs, token);
  } catch (e) {
    console.warn("iscrizioni:", e);
  }
}

function renderSideChannels() {
  const box = $("#sideChannels");
  box.innerHTML = "";
  if (!state.channels?.length) {
    const message = state.channels ? "Non hai ancora iscrizioni"
      : state.user ? "Collega YouTube per vedere i tuoi canali"
      : "Accedi per vedere i tuoi canali";
    const note = el("p", "side-empty");
    note.textContent = message;
    box.appendChild(note);
    return;
  }
  state.channels.slice(0, 25).forEach(ch => {
    const a = el("a", "side-channel",
      `${ch.thumb ? `<img src="${ch.thumb}" alt="" />` : `<span style="font-size:20px">📺</span>`}<span>${esc(ch.title)}</span>`);
    a.href = "#/channel/" + ch.id;
    box.appendChild(a);
  });
}

function channelCard(ch) {
  const c = el("div", "channel-card",
    `${ch.thumb ? `<img src="${ch.thumb}" alt="" />` : `<div class="avatar-fallback">📺</div>`}
     <div class="name">${esc(ch.title)}</div>`);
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
    $("#emptyMsg").textContent = state.channels ? "Non hai ancora iscrizioni."
      : state.accessToken ? "Caricamento iscritti…"
      : state.user ? "Collega YouTube dalla home per vedere i tuoi canali."
      : "Accedi con Google per vedere i tuoi canali iscritti.";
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

/* ---------- Consigliati in home ---------- */
async function loadRecommendations(subscriptions, token) {
  if (!subscriptions.length) return;
  const channelIds = subscriptions.slice(0, 6).map(channel => channel.id).join(",");
  const headers = { Authorization: "Bearer " + token };
  const response = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=contentDetails&id=${channelIds}`, { headers });
  if (!response.ok || token !== state.accessToken) return;
  const data = await response.json();
  const playlists = (data.items || []).map(channel => channel.contentDetails?.relatedPlaylists?.uploads).filter(Boolean);
  const results = await Promise.allSettled(playlists.map(async playlistId => {
    const url = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails,status&maxResults=3&playlistId=${encodeURIComponent(playlistId)}`;
    const response = await fetch(url, { headers });
    if (!response.ok) return [];
    const data = await response.json();
    return (data.items || [])
      .filter(item => item.status?.privacyStatus === "public" && item.contentDetails?.videoId)
      .map(item => ({
        id: item.contentDetails.videoId,
        title: item.snippet.title,
        channel: item.snippet.videoOwnerChannelTitle || item.snippet.channelTitle,
        channelId: item.snippet.videoOwnerChannelId,
        publishedAt: item.contentDetails.videoPublishedAt || item.snippet.publishedAt,
      }));
  }));
  if (token !== state.accessToken) return;
  const videos = results.flatMap(result => result.status === "fulfilled" ? result.value : []);
  videos.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  state.recommendations = Array.from(new Map(videos.map(video => [video.id, video])).values())
    .map(video => ({ ...video, when: video.publishedAt ? timeAgo(video.publishedAt) : "" }));
  renderRecRow();
}

function renderRecRow() {
  if (state.view !== "home") return;
  const personal = state.recommendations.slice(0, 4);
  const personalIds = new Set(personal.map(video => video.id));
  const popular = state.popularVideos.filter(video => !personalIds.has(video.id));
  const featured = [...personal, ...popular.slice(0, 4 - personal.length)];
  $("#recSource").textContent = personal.length === 0 ? "Video popolari"
    : personal.length === featured.length ? "Dai canali a cui sei iscritto"
    : "Dai tuoi canali e dai video popolari";
  $("#recConnect").hidden = !state.user?.id || !tokenClient || Boolean(state.accessToken);
  $("#recRow").replaceChildren(...featured.map(video => videoCard(video, true)));
  if (state.currentChip === "Tutto") {
    const featuredIds = new Set(featured.map(video => video.id));
    const more = state.popularVideos.filter(video => !featuredIds.has(video.id));
    renderGrid(more.length ? more : state.popularVideos);
  }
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
      const hist = state.history
        .map(h => (h.id ? h : Object.assign({ id: h }, DEMO_VIDEOS.find(x => x.id === h) || {})))
        .filter(x => x.title);
      renderGrid(hist.length ? hist : DEMO_VIDEOS);
      if (!hist.length) toast("Cronologia vuota: guarda qualche video!");
      break;
    case "#search":
      showList("search");
      document.body.classList.add("searching");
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
    $("#searchInput").focus();
  });

  $("#loginBtn").addEventListener("click", () => {
    if (CONFIG.CLIENT_ID) toast("Accesso Google non disponibile. Riprova tra poco.");
    else fakeLogin();
  });
  $("#recConnect").addEventListener("click", requestYouTubeAccess);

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
  $("#subBtn").addEventListener("click", () => {
    const b = $("#subBtn");
    const on = b.classList.toggle("on");
    b.textContent = on ? "Iscritto ✓" : "Iscriviti";
    toast(on ? "Iscritto! 🎉" : "Iscrizione rimossa");
  });
  $("#descMore").addEventListener("click", () => {
    const box = $("#descBox");
    box.classList.toggle("open");
    $("#descMore").textContent = box.classList.contains("open") ? "Mostra meno" : "… altro";
  });
  $("#commentsOrder").addEventListener("change", (e) => {
    if (state.current) loadComments(state.current.id, e.target.value);
  });
  $$(".rel-tab").forEach(b => b.addEventListener("click", () => {
    if (state.current) renderRelatedTab(b.dataset.tab, state.current);
  }));

  window.addEventListener("hashchange", route);
}

/* ---------- Avvio ---------- */
bindEvents();
initGoogle();
if (state.channels) renderSideChannels();
route();
