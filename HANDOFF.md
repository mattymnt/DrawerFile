# Handoff

**Obiettivo:** prima versione del sito con 12 tool, più quelli della Fase 1b. Design: `docs/superpowers/specs/2026-12-30-suite-tool-locali-design.md`.

**Fatto:** design e piano approvati. Stile scelto: **B Cassettiera** (colori pieni per categoria, Gabarito + Figtree, `app/app.css`). Task 2-8 tranne le parti rinviate: base, registro, worker, stile e tema, pagina comune dei tool, home, tool "Converti immagine". Task 9: "Comprimi immagine" con confronto prima/dopo. Task 10: "Ridimensiona immagine" (percentuale, pixel, formati 1:1, 4:5, 16:9, 9:16). Task 11: CSP con hash in ogni pagina e come header per i worker, pagine Privacy e Licenze, `scripts/postbuild.ts`. Task 12: `app/sw.js` (struttura subito, motori al primo uso), avviso "Aggiorna", manifest e icone. Review di tutto il branch con le correzioni importanti. Ritocchi UI: anteprime (home, strumento, risultato), scorrimento agli strumenti, X per togliere il file, home compatta. Task 26: pagina "HEIC in JPG" (riusa elaborazione e cursore qualità di Converti). Task 27: FAQ sui metadati (prove in `tests/e2e/metadata.spec.ts`). Task 28: dal risultato si passa a un altro strumento. Task 29: dimensione massima in kB in Comprimi (i PNG restano senza perdita: se non bastano, avviso). Task 30: "Ritaglia e ruota" (un file alla volta, riquadro libero o 1:1, 4:5, 16:9, 9:16, angoli trascinabili e quattro cursori). Task 31: "JPG in PDF" (più immagini, ordine con pulsanti su/giù, A4 o misura dell'immagine, margini 0/1/2 cm). Task 32: "PDF in JPG" (pdf.js, pagine a intervalli, 150 dpi, ZIP, messaggio per i PDF con password). Task 14-17: base video (`app/core/media.ts`, `app/core/storage.ts`), "Converti video", "Comprimi video", "Taglia video". Task 18-21: "Video in GIF", "Estrai audio", "Converti audio", "Unisci e dividi PDF" (Fase 2 finita). Branch `fase-1` (non esiste ancora `main`).

**Da fare:**
1. Task 13, pubblicazione: servono l'ok dell'utente, un repository GitHub e un account Cloudflare. Pages: comando `npm run build`, cartella `build/client` (Node 24 da `.node-version`).
2. Fase 3 (AI): Task 22 (file grandi), 23 (rimuovi sfondo), 24 (upscaling), 25 (controllo finale). Meglio dopo la pubblicazione.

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
- Animazioni: Comprimi e Ridimensiona le rifiutano (tranne i PNG animati in Comprimi, che restano animati); Converti tiene il primo fotogramma e avvisa.
- HEIC: i colori Display P3 delle foto iPhone si convertono in sRGB in `app/core/image.ts`, perché libheif non lo fa.
- Anteprima HEIC: copia piccola creata con `image-resize`, solo per il file mostrato in grande; negli elenchi di più file c'è un'icona.
- Ritaglio: i cursori sono l'alternativa al trascinamento (WCAG 2.5.7) e la via da tastiera; il riquadro è salvato in frazioni, così l'anteprima piccola basta. `ownPreview` in `Tool.tsx` = le opzioni mostrano già il file.
- JPG in PDF: le immagini si ricodificano sempre (orientamento giusto, niente GPS); i PNG restano senza perdita. `reorder` in `Tool.tsx` = l'elenco comune ha su/giù; `from` in `OutputFile` = byte di partenza di un risultato unico.
- PDF in JPG: pdf.js (build legacy) in un worker annidato; canvas e filtri nostri perché nel worker manca `document`. I font Liberation di pdf.js sono GPL e non si pubblicano: per Arial e simili si usano i font del dispositivo. `postbuild.ts` copia il resto in `pdfjs-<versione>/`, salvato offline al primo uso. Risultati multipli da un file: `from` conta il peso una volta.
- Ogni strumento (tranne PDF in JPG, un file solo) usa `eachFile` (`app/core/each-file.ts`): un file che fallisce si salta e si segnala; l'errore generale resta solo se falliscono tutti.
- Video: risultati scritti in OPFS `temp/<id scheda>_…`; la scheda tiene un lock e `cleanTempFiles` cancella all'avvio i file delle schede chiuse (quelli della scheda aperta restano fino alla chiusura). L'id passa al worker nel messaggio. `media.ts` nelle pagine solo con `import()`.
- Comprimi video: sempre MP4; con dimensione massima fa un secondo giro se sfora. Converti copia le tracce compatibili (es. VP9 resta VP9 dentro l'MP4, che alcuni lettori non aprono).
- MP3 e FLAC: codificatori Mediabunny (MPL-2.0) caricati solo se il browser non li ha; dentro ci sono LAME (LGPL, file separato) e libFLAC (BSD), citati in Licenze. Ogg = Opus.
- Video in GIF: senza fine scelta si prendono 15 s dall'inizio; la GIF si fa in memoria. Unisci e dividi PDF: un file si divide, più file si uniscono (nessun selettore). Errori di pdf-lib si riconoscono dal messaggio, non con `instanceof`.
- Niente download da YouTube; estensione come progetto separato.

**Skill locali** (in `.claude/skills/`, non in git): `emil-design-eng` per le rifiniture, `vercel-react-view-transitions` per il passaggio animato home → tool. Da usare nelle rifiniture dopo il Task 10.

**Aperti:** Comprimi conserva i metadati (GPS) nei PNG e nei file già ottimizzati; le FAQ lo dicono, toglierli è una scelta da fare. Trascinando un file, il riquadro non controlla l’estensione (vale per tutti gli strumenti): in "HEIC in JPG" un PNG trascinato viene convertito lo stesso. Colori HEIC provati con un file creato apposta, non con una vera foto iPhone. Privacy: contatto = alias SimpleLogin inserito; nome mostrato "mattymnt". GitHub: account mattymnt; commit già con indirizzo noreply. Header provati solo sul server locale che imita Cloudflare. Link GitHub e sitemap quando esistono repository e dominio. CI mai eseguita. PDF in JPG: non provato con scansioni JBIG2/JPX né con testo cinese/giapponese; su un dispositivo senza Arial né sostituti il testo senza font incorporato potrebbe uscire diverso. Audio e GIF provati solo con file di pochi secondi. Unendo PDF si possono perdere segnalibri e moduli. Video provati solo con file piccoli creati con ffmpeg: non con video veri grandi, HEVC da iPhone o HDR; la cartella temporanea richiede Safari 26. Prove fatte solo su Edge: mancano Firefox, Safari e telefoni. Percorsi molto lunghi su Windows fanno fallire alcune librerie.

**Come verificare:** `npm run typecheck && npm test && npm run build && npm run test:e2e` (in locale su Edge). Le due build vanno in fila: `npm run build` cancella `build/harness`. Registro dei lavori: `.superpowers/sdd/2026-12-30-suite-tool-locali/progress.md`.
