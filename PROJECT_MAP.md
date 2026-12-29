# PROJECT MAP — Al Bancone (Party Game 18+ Capodanno — v1.0 Completa)

> **Documento vivente:** questo file è la singola fonte di verità sull'architettura, design system, regole e stato reale del progetto. Leggerlo sempre all'inizio di ogni nuova chat e aggiornarlo a ogni modifica.

---

## 1. Panoramica & Link Live

- **Nome App:** Al Bancone — Party Game 18+ di Capodanno (Host su PC/Proiettore + Player su Smartphone via QR Code)
- **Versione / Stato:** **v1.0 Completa** — tutte le 11 prove `ready` (5 Con Telefono, 5 Dal Vivo, 1 Intermezzo Speciale), 623 voci nei database JSON + 16 card starter SVG, motore audio Web Audio API, Regia Automatica 50/50, Schermo Intero e Conto alla Rovescia Mezzanotte.
- **URL Pubblico Vercel:** https://drunk-game-psi.vercel.app
- **Repository GitHub:** https://github.com/tommybiggy/drunk-game.git (branch `main`)
- **Stack Tecnologico:** Vite 6 + React 19 + Tailwind CSS 3 + Firebase Realtime Database (`firebase`) + `qrcode.react` + `lucide-react`
- **Routing:** esclusivamente via query string — `/` apre la vista **Host (Proiettore)**, `/?room=CODICE` apre la vista **Player (Smartphone)**. Compatibile sia con Vercel (`vercel.json`) sia con GitHub Pages (`base: './'`).
- **Firebase Realtime Database Live:** configurato su progetto reale `drunk-game-9e2e0` (`europe-west1`) in `src/firebase/config.js` (`isFirebaseConfigured === true`, Modalità Demo Locale disattivata).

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
- **Squadre, Roster Manuale dal PC ("1 Telefono per Squadra") & Manichini:** 2–4 squadre personalizzabili (nomi, colori, **anagrafica giocatori `roster` dal PC** con contatore `- / +` da 1 a 8 e nomi modificabili live sia in Lobby sia nel modale `📱 Dispositivi / QR`), con conteggio separato dei telefoni collegati (`deviceCount`). Quando un giocatore entra da QR, il nickname viene aggiunto automaticamente al `roster`. Nelle sfide Con Telefono qualsiasi smartphone della squadra di turno si sblocca con l'intestazione *"📱 Passa il telefono a: [Nome]"*. + **Squadre Manichino (bot)** reali su Firebase.
- **Durata & Pinte Animate SVG:** `1 ora = 100 cl`, `1 ora e 30 = 150 cl`, `2 ore = 200 cl`, `2 ore e 30 = 250 cl`. Al raggiungimento del `100%` scatta `VictoryScreen`. Fasi automatiche sulla `%` della squadra in testa (`0–33%` / `33–66%` / `66–100%`).
- **Contratto Unico Minigiochi (`GameRouter.jsx`):**
  - `onCompleteRanking(orderedTeamIds, summary)` → assegna punti podio + apre penitenze in Partita Vera; mostra riepilogo + anteprima penitenze con *Rigioca Prova* in Sandbox.
  - `onCompleteDirectPoints(deltasByTeamId, summary)` → per l'Intermezzo Speciale (`Chi Offre di Più`), somma/sottrae `cl` direttamente (clamp `>= 0 cl`), nessun podio standard.
- **Tabelle Punti Podio:**
  - Standard: 4 squadre `25 / 15 / 5 (+Leggera) / 0 (+Pesante)`; 3 squadre `25 / 12 / 0 (+Pesante)`; 2 squadre `25 / 5 (+Leggera)`.
  - `isLongGame: true` (Kahoot): 4 squadre `35 / 20 / 10 (+Leggera) / 0 (+Pesante)`; 3 squadre `35 / 18 / 0 (+Pesante)`; 2 squadre `35 / 10 (+Leggera)`.
- **Penitenze Shot / Sorsi (`1 shot = 2 sorsi`, `½ shot = 1 sorso`):**
  - Mostrano sempre entrambe le alternative e 1 bersaglio casuale fra `Tutta la squadra`, `1 giocatore scelto`, `Estratto a sorte: [Nome]`.
  - Escalation: F1 Leggera (`½ shot/1 sorso` squadra | `1 shot/2 sorsi` singolo), F1 Pesante & F2 Leggera (`1/2` | `1½/3`), F2 Pesante & F3 Leggera (`1½/3` | `2/4`), F3 Pesante (`2/4` | `2½/5`).
- **Eventi Casuali del Barista:** **18 eventi** (colpi di scena e regole di gioco) in `src/data/eventi.json` (caricati in `gameRules.js`, pescati senza ripetizioni via `deckManager.js`, con avviso automatico dopo 2–3 round).
- **Regia Automatica & Capodanno (v1.0):**
  - Pulsante **🎲 PROSSIMA SFIDA CONSIGLIATA** in `MainBarHub` (`src/utils/nightDirector.js`): alterna 50/50 tra Con Telefono e Dal Vivo, non ripete sfide finché non escono tutte, e ogni 2–3 prove principali inserisce uno slot speciale (Intermezzo o Evento del Barista). Badge discreti `Nx` sulle card manuali.
  - Barra superiore sempre visibile sull'Host (`HostUtilityBar.jsx`): **Audio ON/OFF + Volume** (Web Audio API `soundEngine.js`, zero MP3 esterni), **Schermo Intero**, e **🥂 Mezzanotte** (`MidnightOverlay.jsx`, overlay non distruttivo con countdown reale alle `00:00`, *Testa Brindisi!* e fanfara).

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
  - `roomUtils.js` — `normalizeTeams` (unisce `roster` manuale PC + `connectedDevices`, espone `players`, `rosterNames`, `deviceCount`), `normalizePlayers`, `normalizeRosterArray`, `getRealPlayersCount`.
  - `deckManager.js` — Pescaggio casuale senza ripetizioni persistito su `sessionStorage` per tutta la serata (`drawUnique`, `drawMultipleUnique`).
  - `soundEngine.js` — Motore audio sintetizzato da pub via Web Audio API nativa (12 effetti: click, versata birra, tick/urgentTick, buzzer, dartThrow, balloonPop, explosion, sabotage, rouletteTick, reveal, victory).
  - `nightDirector.js` — Regia automatica 50/50 Telefono/Dal Vivo + slot speciali ogni 2–3 round (`pickRecommendedNextAction`).
- **`src/components/common/`:**
  - `FirebaseBanner.jsx` — Avviso compatto quando Firebase usa ancora chiavi placeholder.
  - `ErrorBoundary.jsx` — ErrorBoundary Pub Vintage che avvolge `GameRouter` e `PlayerGameRouter`.
- **`src/components/host/`:**
  - `HostUtilityBar.jsx` & `MidnightOverlay.jsx` — Barra proiettore fissa (Audio ON/OFF + volume, Schermo Intero, 🥂 Mezzanotte) e overlay non distruttivo countdown/brindisi di Capodanno.
  - `HomeScreen.jsx` — Home unificata con stato live stanza + 3 azioni (*Collega Dispositivi*, *Modalità Prova*, *Avvia Partita Vera* con scelta durata).
  - `Lobby.jsx`, `DevicesModal.jsx` & `TeamRosterEditor.jsx` — Schermata *Collega Dispositivi & Squadre*, modale live non distruttivo *📱 Dispositivi / QR* e editor anagrafica `roster` dal PC (`- / +` 1–8 nomi + badge telefoni collegati).
  - `MainBarHub.jsx` — Hub Partita Vera (*Il Bancone*) con pinte, **🎲 PROSSIMA SFIDA CONSIGLIATA**, menu sfide con badge `Nx`, eventi barista, simula podio.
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
  - `intermezzi/` — `ChiOffreDiPiu.jsx`.
  - `phone/` — `FreccetteHost.jsx`, `FreccettePlayer.jsx`, `KahootHost.jsx`, `KahootPlayer.jsx`, `ScarabocchioHost.jsx`, `ScarabocchioPlayer.jsx`, `scarabocchioShared.js`, `BluffHost.jsx`, `BluffPlayer.jsx`, `LunghezzaOndaHost.jsx`, `LunghezzaOndaPlayer.jsx`, `WavelengthDial.jsx`.
- **`src/data/` & `src/assets/memes/` (623 voci JSON + 16 card starter SVG):**
  - `kahoot.json` (**125** domande cultura generale), `mimo.json` (**120** voci brevi visive `{ text, category }`: 42 F1 / 42 F2 / 36 F3), `scarabocchio.json` (**96** frasi disegnabili: 32×3 fasi), `lunghezzaonda.json` (**84** coppie estremi opposti: 28×3 fasi), `holysheep.json` (**64** spunti), `campominato.json` (**54** categorie ampie), `stima.json` (**62** domande numeriche con `funFact`), `eventi.json` (**18** eventi del barista).
  - `bluffStarterCards.js` + `src/assets/memes/` — Loader automatico `import.meta.glob` per immagini meme 18+ (con >=10 custom usa di default solo quelle + toggle starter) + 16 poster trash SVG.

---

## 5. Stato dei Minigiochi (11 Prove in `gamesRegistry.js`)

| # | ID Esatto | Nome | Categoria | Stato | Note Tecniche |
| :- | :-- | :-- | :-- | :-- | :-- |
| 1 | `cronometro-cieco` | Il Cronometro Cieco | `live` | `ready` | Turni dinamici su `maxPlayers` (`Tutti i giocatori` con scarto medio equo vs `Veloce 1 turno`), chiama `[Nome] — [Squadra]`, timer al buio a `3.00s`, Spazio = AVVIA/STOP |
| 2 | `mimo-retrobottega` | Scena da Retrobottega (Mimo 18+) | `live` | `ready` | 60s/turno, selettore `1 turno` / `Tutti i giocatori`, chiama `Al mimo: [Nome]` dal roster, **120 prove brevi visive** `mimo.json` (`{ text, category }`) con badge categoria stile timbro, 2 passi gratis + cooldown 2s + SFX |
| 3 | `telepatia-holy-sheep` | Telepatia da Sbronzi (Holy Sheep) | `live` | `ready` | 2 round/squadra, suggerisce a schermo la `Coppia: [Nome 1] & [Nome 2]` ruotata dal roster, **64 spunti** `holysheep.json`, gettoni `+3/+2/+1/0 pt` |
| 4 | `campo-minato` | Campo Minato al Bancone | `live` | `ready` | 3 round (+ spareggio), **54 categorie** `campominato.json`, timer opzionale 10s, pannello Mina Esplosa + SFX esplosione |
| 5 | `stima-assurda` | Stima Assurda | `live` | `ready` | 5 domande da **62 voci** `stima.json`, reveal animato + `funFact` + SFX |
| 6 | `chi-offre-di-piu` | Chi Offre di Più | `intermezzo` | `ready` | Unico Intermezzo Speciale: Canvas 18s procedurale (`-10..+15 cl`, ~33% negativo, 30–45 oggetti + distrattori), asta live, SFX reveal/buzzer, `onCompleteDirectPoints` |
| 7 | `freccette-palloncini` | Freccette con Palloncini | `phone` | `ready` | Bersaglio Canvas 60fps, mira X→Y anti-doppio-click (`turnStepId`), 5 palloncini Rossi/Neri + SFX lancio/scoppio, Pass Bevuta, 1/3 giri Sandbox |
| 8 | `kahoot-infame` | Kahoot Infame (`isLongGame: true`) | `phone` | `ready` | **125 domande** `kahoot.json`, 1° tocco blocca squadra, Anomalie Infami (~50%), 4 Superpoteri, Domanda al Contrario (F2–F3) + SFX |
| 9 | `scarabocchio-tovagliolo` | Scarabocchio sul Tovagliolo | `phone` | `ready` | Tela tovagliolo 4:3 touch (`touch-action: none`, sync throttled 100ms), **96 frasi** `scarabocchio.json` (`32×3` fasi), 3 Sabotaggi live + SFX + cassetto Sandbox |
| 10 | `bluff-bancone` | Bluff da Bancone (Meme 18+) | `phone` | `ready` | Loader automatico `src/assets/memes/` (`>=10` custom-only + toggle) + 16 poster trash SVG (`bluffStarterCards.js`), Vero/Bluff, 30s racconto, voto 1/squadra (15s), Gran Reveal + SFX |
| 11 | `lunghezza-onda` | Lunghezza d'Onda | `phone` | `ready` | Barometro/radio SVG analogico (`WavelengthDial.jsx`) con saracinesca animata e lancetta drag/slider sincronizzata (~80ms), **84 coppie estremi** `lunghezzaonda.json` (`28×3` fasi), sbirciata segreta telefono/PC, `+4/+3/+2/0 pt` + micro-penitenza fuori onda |

---

## 6. Changelog Recente

- **2026-12-30** — Ribilanciato *Chi Offre di Più* (`ChiOffreDiPiu.jsx`): saldo netto del pacco misterioso sempre in `[-10 cl, +15 cl]` (~33% negativo, 30–45 oggetti tra boccali e teschi + distrattori).
- **2026-12-30** — Aggiunto nuovo minigioco Con Telefono **Lunghezza d'Onda** (`lunghezza-onda`, stile Wavelength): quadrante barometro/radio vintage SVG con saracinesca animata (`WavelengthDial.jsx`), **84 coppie di estremi opposti** in `lunghezzaonda.json` (`28×3` fasi), sync live della lancetta tra telefono e proiettore (~80ms), modalità riserva "Sbircia sul PC" e integrazione completa in Hub, Sandbox e Regia Automatica (totale 11 prove).
- **2026-12-29** — Rimossa completamente *La Roulette del Barista* (`RouletteBarista.jsx` e `roulette.json`) e ripuliti 4 eventi fisici/lampo da `eventi.json` (18 colpi di scena/regole): `Chi Offre di Più` resta l'unico Intermezzo Speciale, totale 10 prove.
- **2026-12-29** — Riscritto completamente `src/data/mimo.json` con **120 prove brevi e immediate** (1–4 parole: film famosi, personaggi iconici, azioni da bar e 18+ visivi, `42+42+36`) in formato `{ text, category }` + badge categoria a timbro in `MimoRetrobottega.jsx`.
- **2026-12-29** — Fix scroll trackpad/rotellina e Fullscreen (`overflow-x: clip`, `:fullscreen { overflow-y: auto }`, rimosso `HostUtilityBar` da PlayerApp, layout Host compattati con `pb-12`), introdotta anagrafica `roster` manuale dal PC (`TeamRosterEditor.jsx`, modalità 1 telefono/squadra con sblocco condiviso *"Passa il telefono a: [Nome]"*) e turni dinamici per giocatori in `CronometroCieco` (scarto medio), `MimoRetrobottega` e `TelepatiaHolySheep`.

---

## Regole Permanenti di Manutenzione & Deploy

1. **All'inizio di ogni nuova chat:** leggere sempre prima `PROJECT_MAP.md`.
2. **Alla fine di ogni modifica al codice:**
   - Aggiornare `PROJECT_MAP.md` (stato minigiochi, nuovi file, ultime 5 righe del Changelog).
   - Eseguire `npm run build` (`npm.cmd run build` su Windows PowerShell) e verificare 0 errori.
   - Eseguire `git add .`, `git commit -m "..."` e `git push` su `main` (trigger automatico deploy Vercel).
   - Includere sempre alla fine della risposta il link cliccabile del sito online su Vercel (appena disponibile) e dell'anteprima locale.
