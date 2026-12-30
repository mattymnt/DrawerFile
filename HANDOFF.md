# Handoff

**Obiettivo:** prima versione del sito con 12 tool. Design: `docs/superpowers/specs/2026-12-30-suite-tool-locali-design.md`.

**Fatto:** ricerca su concorrenti, hosting e licenze; design approvato; piano scritto (`docs/superpowers/plans/2026-12-30-suite-tool-locali.md`); prove riuscite (Task 1, numeri nella spec 9.1). Nessun codice del sito.

**Da fare:**
1. L'utente approva il piano e sceglie come eseguirlo.
2. Fase 1, dal Task 2. Fermarsi al Task 5 (scelta dello stile) e al Task 13 (nome e pubblicazione).

**Decisioni e perché:**
- Progetto nuovo, non fork di OmniTools: grafica e struttura libere (scelta dell'utente).
- React statico: il file resta caricato passando dalla home al tool (scelta dell'utente).
- Cloudflare Pages: traffico statico illimitato e header personalizzati.
- Niente ffmpeg all'inizio: 33 MB, lento, GPL. AVI, WMV e FLV esclusi.
- Niente `@imgly/background-removal`: AGPL.
- Sfondo con U²-Netp (4,4 MB): BiRefNet lite esaurisce la memoria del browser.
- Niente download da YouTube; estensione come progetto separato.

**Aperti:** nome, stile visivo. Prove fatte solo su Edge: mancano Firefox, Safari e telefoni. Percorsi molto lunghi su Windows fanno fallire alcune librerie.

**Come verificare:** niente da eseguire per ora.
