# Handoff

**Obiettivo:** prima versione del sito con 12 tool, più quelli della Fase 1b. Design: `docs/superpowers/specs/2026-12-30-suite-tool-locali-design.md`.

**Fatto:** design e piano approvati. Stile scelto: **B Cassettiera** (colori pieni per categoria, Gabarito + Figtree, `app/app.css`). Task 2-8 tranne le parti rinviate: base, registro, worker, stile e tema, pagina comune dei tool, home, tool "Converti immagine". Task 9: "Comprimi immagine" con confronto prima/dopo. Task 10: "Ridimensiona immagine" (percentuale, pixel, formati 1:1, 4:5, 16:9, 9:16). Task 11: CSP con hash in ogni pagina e come header per i worker, pagine Privacy e Licenze, `scripts/postbuild.ts`. Task 12: `app/sw.js` (struttura subito, motori al primo uso), avviso "Aggiorna", manifest e icone. Branch `fase-1`.

**Da fare:**
1. Review unica di tutto il branch `fase-1`, poi correzioni.
2. Task 13, pubblicazione: servono l'ok dell'utente, un repository GitHub e un account Cloudflare. Pages: comando `npm run build`, cartella `build/client` (Node 24 da `.node-version`).
3. Fase 1b, Task 26-32 (HEIC in JPG, metadati, passo successivo, KB desiderati, ritaglia e ruota, JPG in PDF, PDF in JPG).
4. Fase 2 (video, audio, PDF), dal Task 14.

**Ritocchi UI chiesti dall'utente** (da fare dopo la review, prima di pubblicare):
- Home, al caricamento di un file: anteprima di ciò che si è caricato e scorrimento animato in basso fino alla sezione strumenti (rispettare "riduci movimento").
- Pagina dello strumento: anteprima del file caricato e del file risultato (convertito, ridimensionato, ecc.). Oggi c'è solo il confronto prima/dopo in Comprimi.
Proposte di Gemini approvate dall'utente (stesso momento: dopo la review):
- Home: togliere "Mostra tutti" e azzerare il file caricato con una X accanto al nome.
- Home: ridurre area di rilascio e margini, così le prime card si vedono senza scorrere a 1080p (insieme all'anteprima).
- Converti immagine: la descrizione (IT ed EN) deve citare anche JPG.

**Decisioni e perché:**
- Nome: DrawerFile (scelta dell'utente; .com, .app e GitHub liberi al 2026-12-30, marchi non controllati). La cartella resta `tool-locali`.
- Progetto nuovo, non fork di OmniTools: grafica e struttura libere (scelta dell'utente).
- React statico: il file resta caricato passando dalla home al tool (scelta dell'utente).
- Cloudflare Pages: traffico statico illimitato e header personalizzati.
- I worker non ereditano la CSP della pagina: la ricevono da `public/_headers` (`/assets/*`). Senza quell'header i file dell'utente non sono protetti.
- `404.html` obbligatorio: senza, Cloudflare risponde con la home anche al posto di uno script mancante.
- L'aggiornamento parte solo dal pulsante "Aggiorna"; la cache tiene anche la versione precedente per le altre schede.
- Niente ffmpeg all'inizio: 33 MB, lento, GPL. AVI, WMV e FLV esclusi.
- Niente `@imgly/background-removal`: AGPL.
- Sfondo con U²-Netp (4,4 MB): BiRefNet lite esaurisce la memoria del browser.
- Scartati dall'analisi concorrenti: statistiche, modelli da CDN, ffmpeg, Pro/API, pagine SEO in massa. OCR eventualmente più avanti.
- Niente download da YouTube; estensione come progetto separato.

**Skill locali** (in `.claude/skills/`, non in git): `emil-design-eng` per le rifiniture, `vercel-react-view-transitions` per il passaggio animato home → tool. Da usare nelle rifiniture dopo il Task 10.

**Aperti:** Privacy: contatto = alias SimpleLogin inserito; nome mostrato "mattymnt". GitHub: account mattymnt; commit già con indirizzo noreply. Header provati solo sul server locale che imita Cloudflare. Link GitHub e sitemap quando esistono repository e dominio. CI mai eseguita. Prove fatte solo su Edge: mancano Firefox, Safari e telefoni. Percorsi molto lunghi su Windows fanno fallire alcune librerie.

**Come verificare:** `npm run typecheck && npm test && npm run build && npm run test:e2e` (in locale su Edge). Le due build vanno in fila: `npm run build` cancella `build/harness`. Registro dei lavori: `.superpowers/sdd/2026-12-30-suite-tool-locali/progress.md`.
