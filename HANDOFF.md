# Handoff

**Obiettivo:** prima versione del sito con 12 tool. Design: `docs/superpowers/specs/2026-12-30-suite-tool-locali-design.md`.

**Fatto:** design e piano approvati, prove riuscite. Fase 1: Task 2-4 completi (branch `fase-1`, esecuzione tutta in chat, review unica a fine lavoro). Task 5: tre mockup in `docs/mockups/` (A Banco, B Cassettiera, C Tavolo).

**Da fare:**
1. L'utente sceglie lo stile.
2. Finire il Task 5 (variabili CSS, layout, tema, font in `public/fonts`), poi Task 6-13. Stop al 13 (nome e pubblicazione).

**Decisioni e perché:**
- Progetto nuovo, non fork di OmniTools: grafica e struttura libere (scelta dell'utente).
- React statico: il file resta caricato passando dalla home al tool (scelta dell'utente).
- Cloudflare Pages: traffico statico illimitato e header personalizzati.
- Niente ffmpeg all'inizio: 33 MB, lento, GPL. AVI, WMV e FLV esclusi.
- Niente `@imgly/background-removal`: AGPL.
- Sfondo con U²-Netp (4,4 MB): BiRefNet lite esaurisce la memoria del browser.
- Niente download da YouTube; estensione come progetto separato.

**Aperti:** nome, stile visivo. Prove fatte solo su Edge: mancano Firefox, Safari e telefoni. Percorsi molto lunghi su Windows fanno fallire alcune librerie.

**Come verificare:** `npm run typecheck && npm test && npm run build && npm run test:e2e` (in locale su Edge). Registro dei lavori: `.superpowers/sdd/2026-12-30-suite-tool-locali/progress.md`.
