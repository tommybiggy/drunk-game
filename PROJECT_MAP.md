# PROJECT MAP — Al Bancone (Party Game 18+ Capodanno)

> **Documento vivente:** questo file è la singola fonte di verità sull'architettura, design system, regole e stato reale del progetto. Leggerlo sempre all'inizio di ogni nuova chat e aggiornarlo a ogni modifica.

---

## 1. Panoramica & Link Live

- **Nome App:** Al Bancone — Party Game 18+ di Capodanno (Host su PC/Proiettore + Player su Smartphone via QR Code)
- **URL Pubblico Vercel:** https://drunk-game-psi.vercel.app
- **Repository GitHub:** https://github.com/tommybiggy/drunk-game.git (branch `main`)
- **Stack Tecnologico:** Vite 6 + React 19 + Tailwind CSS 3 + Firebase Realtime Database (`firebase`) + `qrcode.react` + `lucide-react`
- **Routing:** esclusivamente via query string — `/` apre la vista **Host (Proiettore)**, `/?room=CODICE` apre la vista **Player (Smartphone)**. Compatibile sia con Vercel (`vercel.json`) sia con GitHub Pages (`base: './'`).
- **Sync Fallback Locale:** finché `src/firebase/config.js` contiene le chiavi placeholder, `roomService.js` usa `localStorage` + `BroadcastChannel` + listener in-tab (`localListenersByRoom`) per testare Host + Player Test tra schede dello stesso browser.

---

## 2. Design System ("Pub Vintage / Carta & Lavagna")

- **Font (Google Fonts in `index.html`):**
  - Titoli / insegne: `Fraunces` (700, 900) — `.font-pub-title`
  - Sottotitoli / bottoni / badge: `Oswald` (uppercase, tracking largo) — `.font-pub-label`
  - Numeri, punteggi `cl`, timer, codici stanza, scontrini: `Space Mono` — `.font-pub-mono`
  - Testo descrittivo: `Work Sans`
- **Palette:**
  - Sfondo lavagna/legno pub: `#111915` (con grana SVG leggera `.pub-chalkboard`)
  - Card principali (carta sottobicchiere/menu `.paper-card`): `#f3e9d2` / `#ebe0c5` con inchiostro `#1a1714`
  - Pannelli scuri secondari (`.board-panel`): `#1b2420` con bordi ottone/crema `#d4c5a3`
  - Accenti: Ambra Birra `#d97706`, Rosso Timbro `#c83e2b`, Ottone `#b08968`, Verde Lavagna `#26382f`, Verde Vittoria `#2f6f46`, Prugna Anomalia `#6b2152`, Oro Vecchio `#c99a2e`
- **Regole Anti-AI (tassative):**
  - **VIETATI:** `backdrop-blur` / glassmorphism, bagliori neon sfocati, gradienti viola/blu tech, font Inter/Roboto.
  - **OBBLIGATORI:** ombre nette a stampa (`shadow-[5px_5px_0px_#0a0d0b]`), pressione bottoni (`.btn-print`), cornici tratteggiate da sottobicchiere (`.coaster-frame`), timbri d'inchiostro ruotati a bordo doppio (`.vintage-stamp`).
- **Cambio Atmosfera per Fase (sempre vintage):**
  - **Fase 1 – Happy Hour (`0–33%`):** verde bottiglia `#111915`, accenti ambra/ottone `#d97706` / `#b08968`.
  - **Fase 2 – Bancone Caldo (`33–66%`):** lavagna calda `#191310`, accenti rosso timbro/terracotta `#c83e2b` / `#d89b72`.
  - **Fase 3 – Afterhours (`66–100%`):** antracite profondo `#110e0e`, oro vecchio `#c99a2e` e timbri rosso sangue `#9e231b`.

---

## 3. Regole Core del Gioco

- **Flusso a Stanza Unica Persistente:**
  - All'avvio l'Host crea o recupera da `sessionStorage` una singola stanza condivisa tra **Home**, **1. Collega Dispositivi & Squadre**, **Modalità Prova (Sandbox)** e **Partita Vera**.
  - Pulsante **📱 Dispositivi / QR (N connessi)** sempre visibile nella barra superiore (`MainBarHub`, `SandboxBar`, `GameRouter`) per aprire il modale non distruttivo (`DevicesModal.jsx`) senza interrompere il gioco né azzerare pinte/prove; i ritardatari che scansionano il QR entrano subito agganciando la prova attiva.
- **Squadre & Manichini:** 2–4 squadre personalizzabili (nomi, colori, spostamento/rimozione giocatori) + **Squadre Manichino (bot)** reali su Firebase per testare con 1–2 telefoni.
- **Durata & Pinte Animate SVG:** `1 ora = 100 cl`, `1 ora e 30 = 150 cl`, `2 ore = 200 cl`, `2 ore e 30 = 250 cl`. Al raggiungimento del `100%` scatta `VictoryScreen`. Fasi automatiche sulla `%` della squadra in testa (`0–33%` / `33–66%` / `66–100%`).
- **Contratto Unico Minigiochi (`GameRouter.jsx`):**
  - `onCompleteRanking(orderedTeamIds, summary)` → assegna punti podio + apre penitenze in Partita Vera; mostra riepilogo + anteprima penitenze con *Rigioca Prova* in Sandbox.
  - `onCompleteDirectPoints(deltasByTeamId, summary)` → per i 2 Intermezzi, somma/sottrae `cl` direttamente (clamp `>= 0 cl`), nessun podio standard.
- **Tabelle Punti Podio:**
  - Standard: 4 squadre `25 / 15 / 5 (+Leggera) / 0 (+Pesante)`; 3 squadre `25 / 12 / 0 (+Pesante)`; 2 squadre `25 / 5 (+Leggera)`.
  - `isLongGame: true` (Kahoot): 4 squadre `35 / 20 / 10 (+Leggera) / 0 (+Pesante)`; 3 squadre `35 / 18 / 0 (+Pesante)`; 2 squadre `35 / 10 (+Leggera)`.
- **Penitenze Shot / Sorsi (`1 shot = 2 sorsi`, `½ shot = 1 sorso`):**
  - Mostrano sempre entrambe le alternative e 1 bersaglio casuale fra `Tutta la squadra`, `1 giocatore scelto`, `Estratto a sorte: [Nome]`.
  - Escalation: F1 Leggera (`½ shot/1 sorso` squadra | `1 shot/2 sorsi` singolo), F1 Pesante & F2 Leggera (`1/2` | `1½/3`), F2 Pesante & F3 Leggera (`1½/3` | `2/4`), F3 Pesante (`2/4` | `2½/5`).
- **Eventi Casuali del Barista:** 8 eventi in `gameRules.js` (con avviso automatico dopo 2–3 round).

---

## 4. Mappa Cartelle e File Chiave

- **Root:**
  - `index.html`, `vite.config.js` (`base: './'`), `tailwind.config.js`, `vercel.json` (SPA rewrite), `AGENTS.md` (regole permanenti workspace), `PROJECT_MAP.md`.
- **`src/firebase/`:**
  - `config.js` — Configurazione Firebase Realtime Database + flag `isFirebaseConfigured`.
  - `roomService.js` — CRUD stanza, sync real-time (`subscribeToRoom`), podio, punti diretti, penitenze, eventi, manichini, `gameState`/`gameActions` + fallback locale in-tab e cross-tab.
- **`src/config/`:**
  - `gameRules.js` — Durate, fasi vintage, tabelle podio, matrice penitenze, `rollPenalty`, 8 eventi del barista.
  - `gamesRegistry.js` — Registro centrale delle 11 prove (metadata, `status`, `component` Host e `playerComponent` Smartphone).
- **`src/utils/`:**
  - `roomUtils.js` — `normalizeTeams`, `normalizePlayers`, `getRealPlayersCount` (normalizza mappe/campi undefined di Firebase).
  - `deckManager.js` — Pescaggio casuale senza ripetizioni nella sessione (`drawUnique`, `drawMultipleUnique`).
- **`src/components/common/`:**
  - `FirebaseBanner.jsx` — Avviso compatto quando Firebase usa ancora chiavi placeholder.
  - `ErrorBoundary.jsx` — ErrorBoundary Pub Vintage che avvolge `GameRouter` e `PlayerGameRouter`.
- **`src/components/host/`:**
  - `HomeScreen.jsx` — Home unificata con stato live stanza + 3 azioni (*Collega Dispositivi*, *Modalità Prova*, *Avvia Partita Vera* con scelta durata).
  - `Lobby.jsx` — Schermata *Collega Dispositivi & Squadre* (QR, URL base, 2–4 squadre, sposta/rimuovi giocatori, manichini).
  - `DevicesModal.jsx` — Modale non distruttivo *📱 Dispositivi / QR* apribile in qualsiasi momento durante il gioco.
  - `MainBarHub.jsx` — Hub Partita Vera (*Il Bancone*) con pinte, menu sfide, eventi barista, simula podio.
  - `BeerPint.jsx` — Pinta illustrata SVG vintage con base spessa, tacche `25/50/75/100%`, bollicine e schiuma.
  - `SandboxBar.jsx` & `SandboxHub.jsx` — Barra fissa (Fase 1/2/3, Dispositivi/QR, Torna al Menu Prove, Home) e catalogo test prove.
  - `PenaltyModal.jsx`, `EventModal.jsx`, `SimulatePodiumModal.jsx`, `VictoryScreen.jsx` — Modali e schermata podio finale.
- **`src/components/player/`:**
  - `PlayerJoin.jsx` — Ingresso smartphone con nickname, scelta squadra e persistenza `localStorage`.
  - `PlayerWaiting.jsx` — Schermata *Al Bancone* con pinta della squadra, stato live, alert eventi e penitenze.
  - `PlayerGameRouter.jsx` — Router smartphone: controller dedicato per sfide con telefono o schermata *Telefoni sul tavolo* per live/intermezzi.
- **`src/games/`:**
  - `GameRouter.jsx`, `GamePlaceholder.jsx`, `index.js` — Router unico Host + placeholder per prove non ancora sviluppate.
  - `shared/RankingReview.jsx`, `shared/LiveGamePlayerView.jsx` — Verifica podio con risoluzione manuale pari merito + schermata telefono live.
  - `live/` — `CronometroCieco.jsx`, `MimoRetrobottega.jsx`, `TelepatiaHolySheep.jsx`, `CampoMinato.jsx`, `StimaAssurda.jsx`.
  - `intermezzi/` — `ChiOffreDiPiu.jsx`, `RouletteBarista.jsx`.
  - `phone/` — `FreccetteHost.jsx`, `FreccettePlayer.jsx`, `KahootHost.jsx`, `KahootPlayer.jsx`, `ScarabocchioHost.jsx`, `ScarabocchioPlayer.jsx`, `scarabocchioShared.js`, `BluffHost.jsx`, `BluffPlayer.jsx`.
- **`src/data/` & `src/assets/memes/`:**
  - `mimo.json`, `holysheep.json`, `campominato.json`, `stima.json`, `roulette.json`, `kahoot.json`, `scarabocchio.json` — Database JSON separati pescati via `deckManager.js`.
  - `bluffStarterCards.js` + `src/assets/memes/` — Loader automatico `import.meta.glob` per immagini meme 18+ con fallback integrato di 16 poster trash SVG.

---

## 5. Stato dei Minigiochi (11 Prove in `gamesRegistry.js`)

| # | ID Esatto | Nome | Categoria | Stato | Note Tecniche |
| :- | :-- | :-- | :-- | :-- | :-- |
| 1 | `cronometro-cieco` | Il Cronometro Cieco | `live` | `ready` | Timer scompare a `3.00s` ("AL BUIO!"), Spazio = AVVIA/STOP, range scalato per fase |
| 2 | `mimo-retrobottega` | Scena da Retrobottega (Mimo 18+) | `live` | `ready` | 60s/squadra, `mimo.json` diviso `phase1/2/3`, 2 passi gratis + cooldown 2s |
| 3 | `telepatia-holy-sheep` | Telepatia da Sbronzi (Holy Sheep) | `live` | `ready` | 2 round/squadra, `holysheep.json`, gettoni `+3/+2/+1/0 pt` |
| 4 | `campo-minato` | Campo Minato al Bancone | `live` | `ready` | 3 round (+ spareggio), `campominato.json`, timer opzionale 10s, pannello Mina Esplosa |
| 5 | `stima-assurda` | Stima Assurda | `live` | `ready` | 5 domande numeriche da `stima.json`, reveal animato + `funFact`, calcolo distanze |
| 6 | `chi-offre-di-piu` | Chi Offre di Più | `intermezzo` | `ready` | Canvas 18s procedurale (`-15..+30 cl`, ~32% rischio negativo), asta live, `onCompleteDirectPoints` |
| 7 | `roulette-barista` | La Roulette del Barista | `intermezzo` | `ready` | Scommessa al buio (`10/15 cl`), rullo `roulette.json`, timer 15s, `onCompleteDirectPoints` |
| 8 | `freccette-palloncini` | Freccette con Palloncini | `phone` | `ready` | Bersaglio Canvas 60fps, mira X→Y anti-doppio-click (`turnStepId`), 5 palloncini Rossi/Neri, Pass Bevuta, 1/3 giri Sandbox |
| 9 | `kahoot-infame` | Kahoot Infame (`isLongGame: true`) | `phone` | `ready` | 38 domande `kahoot.json`, 1° tocco blocca squadra, Anomalie Infami (~50%), 4 Superpoteri, Domanda al Contrario (F2–F3) |
| 10 | `scarabocchio-tovagliolo` | Scarabocchio sul Tovagliolo | `phone` | `ready` | Tela tovagliolo 4:3 touch (`touch-action: none`, sync throttled 100ms normalizzata 0–1), 39 frasi `scarabocchio.json` (`phase1/2/3`), 3 Sabotaggi live (Vista Sbronza, Inchiostro Invisibile, Tavolo Capovolto) + cassetto Sandbox |
| 11 | `bluff-bancone` | Bluff da Bancone (Meme 18+) | `phone` | `ready` | Loader automatico `src/assets/memes/` (`import.meta.glob`) + 16 card starter trash SVG (`bluffStarterCards.js`), scelta segreta Vero/Bluff, 30s racconto, voto bloccato 1/squadra (15s), Gran Reveal & penitenza sgamato da tutti |

---

## 6. Changelog Recente

- **2026-12-29** — Implementate le ultime 2 Sfide Con Telefono (`Scarabocchio sul Tovagliolo` con tela live + 3 sabotaggi e `Bluff da Bancone: Meme 18+` con archivio automatico `src/assets/memes/` + 16 card starter SVG): tutte le 11 prove ora sono `ready`!
- **2026-12-29** — Salvato URL pubblico Vercel (`https://drunk-game-psi.vercel.app`) in `PROJECT_MAP.md` e `AGENTS.md`.
- **2026-12-29** — Creati `PROJECT_MAP.md`, `vercel.json`, regole permanenti di deploy automatico in `AGENTS.md` e primo push su GitHub (`main`).
- **2026-12-29** — Riorganizzato il flusso a Stanza Unica (*1. Collega Dispositivi & Squadre*, `DevicesModal` live non distruttivo), aggiunti `normalizeTeams` + `ErrorBoundary` e risolto il bug di notifica in-tab nel sync locale che bloccava "Avvia Test".
- **2026-12-29** — Implementate le prime 2 Sfide Con Telefono (`Freccette con Palloncini` e `Kahoot Infame` con Anomalie Infami, Superpoteri e Domande al Contrario) + `PlayerGameRouter.jsx` e sync `gameState`/`gameActions`.

---

## Regole Permanenti di Manutenzione & Deploy

1. **All'inizio di ogni nuova chat:** leggere sempre prima `PROJECT_MAP.md`.
2. **Alla fine di ogni modifica al codice:**
   - Aggiornare `PROJECT_MAP.md` (stato minigiochi, nuovi file, ultime 5 righe del Changelog).
   - Eseguire `npm run build` (`npm.cmd run build` su Windows PowerShell) e verificare 0 errori.
   - Eseguire `git add .`, `git commit -m "..."` e `git push` su `main` (trigger automatico deploy Vercel).
   - Includere sempre alla fine della risposta il link cliccabile del sito online su Vercel (appena disponibile) e dell'anteprima locale.
