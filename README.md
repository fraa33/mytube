# MyTube 🎬 — clone di YouTube senza pubblicità

Un clone di YouTube che funziona su **PC, iPhone e Android**.

## Caratteristiche

| Requisito | Come è risolto |
|---|---|
| 1. Tutti i video di YouTube | Ricerca completa tramite **YouTube Data API v3** (se hai una chiave). Senza chiave, mostra una selezione demo. |
| 2. Account YouTube | **Accesso con Google** (Google Identity Services): avatar, nome e canali nella sidebar. |
| 3. Niente pubblicità | Il player è `youtube-nocookie` con `modestbranding` — niente banner, niente sidebar suggerimenti. Con **YouTube Premium** il player video è totalmente ads-free. |
| 4. iPhone e Android | Layout **responsive**: bottom-nav su mobile, sidebar su desktop. Installabile come app (PWA) dalla schermata Home. |

## Come aprirlo

### Sul computer
Doppio clic su `index.html` — oppure, per la migliore esperienza:

```powershell
cd C:\Users\Francesco\Downloads\youtube
python -m http.server 8080
# poi apri http://localhost:8080
```

### Su iPhone / Android
1. Metti la cartella su un server web (anche gratis su GitHub Pages / Netlify).
2. Apri l'indirizzo in Safari (iPhone) o Chrome (Android).
3. **Menu → "Aggiungi a schermata Home"** → si installa come app a tutto schermo.

## Attivare account e ricerca completa (facoltativo ma consigliato)

Senza chiavi l'app funziona già (dati demo). Per la ricerca reale e il login:

1. Vai su [Google Cloud Console](https://console.cloud.google.com/) → crea un progetto.
2. Abilita **YouTube Data API v3**.
3. Crea una **chiave API** → incollala in `app.js` come `API_KEY`.
4. Crea un **OAuth Client ID** (tipo "Web application", dominio autorizzato = quello del sito) → incollalo come `CLIENT_ID`.

```js
const CONFIG = {
  API_KEY: "AIzaSy...",   // ← la tua
  CLIENT_ID: "....apps.googleusercontent.com",
};
```

> Nota: YouTube **mostra** ancora qualche spot nei video *prima* del filmato se non hai YouTube Premium; il clone in sé non ha banner né pubblicità nella navigazione.

## Struttura

```
youtube/
├── index.html    → interfaccia (header, sidebar, griglia, player, bottom-nav)
├── style.css     → stile dark in stile YouTube, responsive
├── app.js        → logica: router, ricerca, API, login Google, demo data
├── manifest.json → PWA per installare l'app sul telefono
└── README.md
```