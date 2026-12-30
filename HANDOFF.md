# Handoff

**Obiettivo:** prima versione del sito con 12 tool. Design: `docs/superpowers/specs/2026-12-30-suite-tool-locali-design.md`.

**Fatto:** design e piano approvati. Stile scelto: **B Cassettiera** (colori pieni per categoria, Gabarito + Figtree, `app/app.css`). Task 2-8 tranne le parti rinviate: base, registro, worker, stile e tema, pagina comune dei tool, home, tool "Converti immagine". Task 9: "Comprimi immagine" con confronto prima/dopo. Branch `fase-1`.

**Da fare:**
1. Task 10 (ridimensiona), poi 11 (privacy/CSP), 12 (offline), 13 (nome e pubblicazione, serve l'utente).
2. Review unica di tutto il branch a fine fase.

**Decisioni e perché:**
- Progetto nuovo, non fork di OmniTools: grafica e struttura libere (scelta dell'utente).
- React statico: il file resta caricato passando dalla home al tool (scelta dell'utente).
- Cloudflare Pages: traffico statico illimitato e header personalizzati.
- Niente ffmpeg all'inizio: 33 MB, lento, GPL. AVI, WMV e FLV esclusi.
- Niente `@imgly/background-removal`: AGPL.
- Sfondo con U²-Netp (4,4 MB): BiRefNet lite esaurisce la memoria del browser.
- Niente download da YouTube; estensione come progetto separato.

**Skill locali** (in `.claude/skills/`, non in git): `emil-design-eng` per le rifiniture, `vercel-react-view-transitions` per il passaggio animato home → tool. Da usare nelle rifiniture dopo il Task 10.

**Aperti:** nome (in pagina c'è il segnaposto "tool locali"). "PocketKit", proposto dall'utente, è già usato da siti di tool nel browser (pocketkit.app, pocketkit.io) e pocketkit.pages.dev è occupato: aspetta la sua scelta. Link GitHub e sitemap quando esistono repository e dominio. CI mai eseguita. Prove fatte solo su Edge: mancano Firefox, Safari e telefoni. Percorsi molto lunghi su Windows fanno fallire alcune librerie.

**Come verificare:** `npm run typecheck && npm test && npm run build && npm run test:e2e` (in locale su Edge). Registro dei lavori: `.superpowers/sdd/2026-12-30-suite-tool-locali/progress.md`.
