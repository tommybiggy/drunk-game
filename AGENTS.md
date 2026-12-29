# Regole Permanenti del Workspace

## 1. Mappa del Progetto (`PROJECT_MAP.md`)
- All'inizio di ogni nuova chat, **leggi sempre prima `PROJECT_MAP.md`** nella root del progetto per conoscere stato reale, design system, regole e file esistenti.
- Alla fine di **OGNI modifica** al codice, **aggiorna `PROJECT_MAP.md`** (stato dei minigiochi, nuovi file, link live Vercel quando comunicato, e le ultime 5 voci del Changelog Recente).

## 2. Verifica Build & Deploy Automatico su GitHub + Vercel
- Alla fine di ogni modifica:
  1. Esegui `npm.cmd run build` (equivalente a `npm run build` su PowerShell Windows) e verifica che termini con **0 errori**.
  2. Esegui `git add .`, `git commit -m "<messaggio chiaro>"` e `git push` sul branch `main` (remote `origin` → `https://github.com/tommybiggy/drunk-game.git`) così Vercel aggiorna automaticamente la versione online.

## 3. Avvio Server Locale & Link Finali nella Risposta
- **Non spiegare** all'utente come avviare l'applicazione.
- Controlla se il server di sviluppo Vite è già attivo in background; se non lo è, avvialo direttamente in background (daemon, fuori dalla sandbox su Windows così da essere raggiungibile dal browser) con `npm.cmd run dev -- --host`.
- Includi **sempre alla fine della risposta** i link cliccabili:
  - **Sito online Vercel** (appena fornito dall'utente e salvato in `PROJECT_MAP.md`)
  - **Anteprima locale** (`http://localhost:5173/`) e indirizzo di rete LAN (`--host`) quando utile.
