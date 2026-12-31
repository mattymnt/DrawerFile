# Suite di tool locali: piano di lavoro

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** pubblicare un sito statico gratuito con 12 tool per immagini, video, audio e PDF che lavorano solo nel browser.

**Architecture:** app React con pagine generate alla build. Ogni tool è una cartella raccolta da un registro automatico; l'elaborazione gira in un Web Worker creato per ogni operazione. Motori e modelli si caricano solo quando servono.

**Tech Stack:** TypeScript, Vite, React Router (`ssr: false` + `prerender`), Tailwind, shadcn/ui, jSquash, libheif-js, Mediabunny, gifenc, pdf-lib, ONNX Runtime Web, fflate, Vitest, Playwright, axe.

**Spec:** `docs/superpowers/specs/2026-12-30-suite-tool-locali-design.md`

## Global Constraints

- I file dell'utente non escono mai dal dispositivo; nessuna CDN esterna, nessuna statistica.
- Solo file statici; massimo 25 MiB (26.214.400 byte) per file pubblicato.
- Licenza MIT; nessuna dipendenza GPL o AGPL. Le LGPL restano in file separati.
- WCAG 2.2 AA; aree toccabili di almeno 44 px; layout da 320 px; zoom 200%.
- Testi in italiano e inglese; niente gergo tecnico fuori da "Opzioni avanzate".
- Browser: ultime due versioni di Chrome, Edge, Firefox, Safari.
- Conferma dell'utente prima di scaricare motori o modelli oltre 10 MB.
- Le dipendenze si installano alla versione corrente e si bloccano nel lockfile.

## Review Focus

1. **File con estensione sbagliata o corrotto:** errore comprensibile, file e opzioni restano (Task 4).
2. **Foto da telefono ruotata o PNG trasparente convertito in JPG:** orientamento giusto, sfondo bianco e non nero (Task 8).
3. **Più file con lo stesso nome:** nessuno viene sovrascritto nello ZIP (Task 6).
4. **Video senza audio, o con codec che il browser non legge:** il video muto si converte; il codec mancante si segnala prima di iniziare (Task 14, 15, 19).
5. **PDF protetto da password:** messaggio specifico, non un errore generico (Task 21).

## Struttura

```text
app/core/types.ts       contratti condivisi
app/core/registry.ts    raccolta dei tool e ricerca
app/core/runner.ts      avvio, avanzamento, annullamento
app/core/worker.ts      punto d'ingresso del worker
app/core/storage.ts     file temporanei su OPFS
app/core/assets.ts      download, unione e cache dei file grandi
app/core/i18n.ts        testi comuni e percorsi
app/core/image.ts       lettura e scrittura immagini
app/core/media.ts       funzioni comuni Mediabunny
app/tools/<id>/         meta.ts, Tool.tsx, process.ts, process.test.ts
app/components/         interfaccia comune
app/routes/             home, tool, privacy, licenze
scripts/postbuild.ts    CSP, divisione file, controllo dimensioni
tests/e2e/              percorsi completi
tests/fixtures/         piccoli file veri, generati da noi
```

---

## Fase 0: prove

### Task 1: prove usa e getta (completato)

Risultati nella spec, sezione 9.1. Cartella `spike/` eliminata.

- [x] Misurare BiRefNet lite e U²-Netp su foto con persona, animale e oggetto: tempo a freddo, tempo a regime, qualità a vista.
- [x] Misurare Real-ESRGAN general x4v3 su un'immagine 1024×1024, con WebGPU e con il solo processore.
- [x] Convertire con Mediabunny un video da oltre 2 GB, scrivendo su OPFS; registrare tempo e memoria.
- [x] Riportare numeri e scelta del modello nella spec, sezione 9.

**Criteri:** un modello è accettato con WebGPU se impiega meno di 10 s a immagine; il video passa se il risultato si apre e la memoria della pagina resta sotto 1 GB.

---

## Fase 1: base e tool immagini

### Task 2: progetto, lingue e pagine generate

**Files:** Create `package.json`, `react-router.config.ts`, `vite.config.ts`, `app/root.tsx`, `app/routes.ts`, `app/routes/home.tsx`, `app/core/types.ts`, `app/core/i18n.ts`, `.github/workflows/ci.yml`, `LICENSE`, `README.md`. Test: `app/core/i18n.test.ts`, `tests/e2e/pages.spec.ts`.

**Interfaces: Produces**

```ts
export type Lang = 'it' | 'en'
export type Category = 'image' | 'video' | 'audio' | 'pdf'
export type Stage = 'loading' | 'reading' | 'processing' | 'saving'
export type ErrorCode = 'unreadable' | 'unsupported' | 'encrypted' | 'too-large' | 'no-space' | 'no-audio' | 'download' | 'unknown'
export class ToolError extends Error { constructor(public code: ErrorCode) }
export interface OutputFile { name: string; blob: Blob }
export type OnProgress = (p: { stage: Stage; ratio: number | null }) => void
export type ProcessFn<O> = (files: File[], options: O, onProgress: OnProgress) => Promise<OutputFile[]>
export interface ToolText { slug: string; title: string; description: string; steps: [string, string, string]; faq: { q: string; a: string }[]; keywords: string[] }
export interface ToolMeta { id: string; category: Category; accept: string[]; multiple: boolean; text: Record<Lang, ToolText> }
// i18n.ts
export function t(lang: Lang, key: MessageKey): string
export function pickLang(preferred: readonly string[]): Lang
```

- [ ] Test: `pickLang(['it-IT','en'])` → `'it'`; `pickLang(['fr'])` → `'en'`; le due lingue hanno le stesse chiavi.
- [ ] `git init`, creare il progetto, `ssr: false`, `prerender` di `/`, `/it/`, `/en/`. La radice reindirizza con `pickLang(navigator.languages)` e contiene comunque due link visibili.
- [ ] E2E: ogni pagina ha `lang` corretto, un solo `h1`, titolo, descrizione e link `hreflang`.
- [ ] Comandi: `npm run dev`, `build`, `test`, `test:e2e`, `typecheck`. La CI li esegue tutti su ogni modifica; Playwright usa Chromium, Firefox e WebKit.
- [ ] Verifica: `npm run typecheck && npm test && npm run build && npm run test:e2e` tutti verdi. Commit `chore: base del progetto`.

### Task 3: registro e ricerca

**Files:** Create `app/core/registry.ts`, `app/core/registry.test.ts`.

**Interfaces: Produces** `tools: ToolMeta[]`, `getTool(lang, slug): ToolMeta | undefined`, `searchTools(lang, query, tools): ToolMeta[]`, `toolsForFiles(files: Pick<File,'name'>[], tools): ToolMeta[]`, `toolPaths(): string[]`

- [ ] Test con metadati finti: `'heic'` trova il convertitore; `'PERCHÉ'` e `'perche'` danno lo stesso risultato; query vuota restituisce tutto; `['a.HEIC']` trova i tool che accettano `.heic`; due file escludono i tool con `multiple: false`; tipi misti restituiscono solo i tool che li accettano tutti.
- [ ] Test: id e slug duplicati fanno fallire la suite.
- [ ] Implementare con `import.meta.glob('../tools/*/meta.ts', { eager: true })`; `prerender` e sitemap usano `toolPaths()`.
- [ ] Verifica: `npm test`. Commit `feat: registro dei tool`.

### Task 4: esecuzione nel worker

**Files:** Create `app/core/runner.ts`, `app/core/worker.ts`, `tests/e2e/runner.spec.ts`.

**Interfaces: Produces** `runTool(id: string, files: File[], options: unknown, opts: { onProgress: OnProgress; signal: AbortSignal }): Promise<OutputFile[]>`

- [ ] Test in browser: l'avanzamento arriva in ordine; un `ToolError('unreadable')` nel worker conserva il codice; un errore qualsiasi diventa `unknown`; l'annullamento rifiuta con `AbortError` entro 200 ms.
- [ ] Implementare: un worker per operazione, `import.meta.glob('../tools/*/process.ts')` caricato su richiesta. Annullare significa sempre `worker.terminate()`; per questo `ProcessFn` non riceve il segnale.
- [ ] Commit `feat: esecuzione in background`.

### Task 5: stile (serve la scelta dell'utente)

**Files:** Create `docs/mockups/`, `app/app.css`, `app/components/Layout.tsx`, `app/components/ThemeToggle.tsx`, `public/fonts/`.

- [ ] Preparare tre mockup davvero diversi di home e pagina tool, chiaro e scuro, telefono e computer.
- [ ] **Fermarsi:** l'utente sceglie. Poi trasformare la scelta in variabili CSS.
- [ ] Layout con link "Vai al contenuto", lingua, tema e GitHub. Tema: sistema, chiaro, scuro; nessun lampo al caricamento.
- [ ] E2E: axe senza violazioni nei due temi; nessuno scorrimento orizzontale a 320 px.
- [ ] Commit `feat: stile e layout`.

### Task 6: pagina comune dei tool

**Files:** Create `app/routes/tool.tsx`, `app/components/{DropZone,FileList,Progress,Result,ErrorMessage}.tsx`, `app/core/download.ts`, `app/core/download.test.ts`, `app/core/session.ts`, `tests/e2e/tool-page.spec.ts`.

**Interfaces**
- Consumes: `runTool`, `getTool`.
- Produces: ogni `Tool.tsx` esporta `defaultOptions: O` e `default function Options(p: { files: File[]; value: O; onChange(v: O): void; lang: Lang })`; `uniqueNames(names: string[]): string[]`; `zipFiles(files: OutputFile[]): Promise<Blob>`; `pendingFiles` in `session.ts`, che conserva i file tra home e tool.

- [ ] Test: `uniqueNames(['a.png','a.png'])` → `['a.png','a (2).png']`.
- [ ] Implementare i cinque stati della spec, sezione 5. Fine ed errori spostano il focus; l'avanzamento è annunciato ogni 25%.
- [ ] E2E solo da tastiera: scegliere un file, avviare, scaricare. Verificare anche che dopo un errore file e opzioni siano ancora lì.
- [ ] Commit `feat: pagina dei tool`.

### Task 7: home

**Files:** Modify `app/routes/home.tsx`. Create `app/components/{SearchBox,ToolCard,CategoryFilter}.tsx`, `tests/e2e/home.spec.ts`.

- [ ] E2E: cercando "mp3" restano solo i tool pertinenti e il numero dei risultati viene annunciato; un file lasciato sulla home filtra i tool ed è già caricato nella pagina scelta; nessun risultato mostra "Mostra tutti".
- [ ] Commit `feat: home`.

### Task 8: converti immagine

**Files:** Create `app/core/image.ts`, `app/tools/image-convert/*`, `tests/fixtures/`.

**Interfaces: Produces**

```ts
export type ImageFormat = 'png' | 'jpg' | 'webp' | 'avif'
export function decodeImage(file: File): Promise<ImageData>
export function encodeImage(img: ImageData, format: ImageFormat, quality: number): Promise<Blob>
export function renameTo(name: string, ext: string): string
```

- [ ] Test in browser: ogni formato di uscita ha i byte iniziali giusti; un JPG con orientamento EXIF 6 esce diritto; un PNG trasparente in JPG ha angoli bianchi; HEIC si legge; un file di testo rinominato `.png` dà `unreadable`; `renameTo('foto.vacanza.heic','jpg')` → `'foto.vacanza.jpg'`.
- [ ] Opzioni: formato (predefinito JPG), qualità 80. Immagini oltre 100 megapixel danno `too-large`.
- [ ] Commit `feat: converti immagine`.

### Task 9: comprimi immagine

**Files:** Create `app/tools/image-compress/*`. **Consumes:** `decodeImage`, `encodeImage`.

- [ ] Test: il risultato conserva formato e dimensioni; se non è più piccolo si restituisce l'originale con l'avviso "Già ottimizzata".
- [ ] Opzioni: Alta 85, Equilibrata 75 (predefinita), Leggera 55. PNG senza perdita con OxiPNG. Confronto prima/dopo comandabile anche da tastiera.
- [ ] Commit `feat: comprimi immagine`.

### Task 10: ridimensiona immagine

**Files:** Create `app/tools/image-resize/*`. **Produces:** `fitSize(w, h, opts): { width: number; height: number }`

- [ ] Test: 4000×3000 con larghezza 1000 → 1000×750; 50% → 2000×1500; il lato minimo è 1; formato 1:1 ritaglia al centro senza deformare.
- [ ] Commit `feat: ridimensiona immagine`.

### Task 11: privacy verificabile

**Files:** Create `scripts/postbuild.ts`, `scripts/postbuild.test.ts`, `public/_headers`, `app/routes/{privacy,licenses}.tsx`, `tests/e2e/privacy.spec.ts`.

- [x] CSP per pagina in un tag `meta`, con hash degli script in linea: `default-src 'self'; connect-src 'self' blob:; script-src 'self' 'wasm-unsafe-eval' <hash>; worker-src 'self' blob:; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'`.
- [x] `_headers`: `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Content-Security-Policy: frame-ancestors 'none'`.
- [x] `postbuild` fallisce se un file supera 26.214.400 byte o se una dipendenza di produzione è GPL o AGPL.
- [x] E2E su ogni tool: nessuna richiesta verso altri siti, nessuna richiesta con corpo, nessuna violazione CSP.
- [x] Commit `feat: privacy e licenze`.

### Task 12: uso offline

**Files:** Create `app/sw.js`, `public/manifest.webmanifest`, icone; `tests/e2e/offline.spec.ts`.

- [x] E2E: dopo la prima visita, senza rete, la home si apre e Converti immagine funziona se già usato. Una nuova versione non interrompe un'elaborazione: mostra "Aggiorna".
- [x] Commit `feat: uso offline`.

### Task 13: prima pubblicazione (serve l'utente)

- [ ] **Fermarsi:** l'utente sceglie il nome, crea gli account GitHub e Cloudflare se mancano e approva la pubblicazione.
- [ ] Collegare il repository a Cloudflare Pages: comando `npm run build`, cartella `build/client`.
- [ ] Verificare sul sito pubblico: header presenti, i tre tool funzionano, Lighthouse da telefono con accessibilità 100 e prestazioni almeno 90 sulla home.

---

## Fase 1b: aggiunte dall'analisi dei concorrenti (dopo la pubblicazione, prima della Fase 2)

Approvate il 2026-12-30. L'ordine è quello di esecuzione.

### Task 26: pagina "HEIC in JPG"

- [x] `app/tools/heic-to-jpg/` che riusa l'elaborazione di Converti immagine; accetta solo HEIC/HEIF, con testi e FAQ propri.
- [x] Test: un HEIC diventa un JPG; slug IT ed EN. Commit.

### Task 27: dire che i metadati spariscono

- [x] FAQ IT ed EN in Converti e Comprimi: posizione GPS e altri metadati non passano nel risultato. Prima verificarlo per ogni formato di uscita (PNG compresso compreso).
- [x] Test: un JPG con EXIF/GPS esce senza. Commit.

### Task 28: passo successivo dopo il risultato

- [x] Nella pagina del risultato, link agli strumenti che accettano quel file, passando il risultato senza ricaricarlo (`app/core/session.ts`).
- [x] Test: converti → comprimi senza scegliere di nuovo il file. Commit.

### Task 29: dimensione desiderata in KB (Comprimi)

- [x] Campo facoltativo "Dimensione massima"; si cerca la qualità più alta che ci sta. Obiettivo irraggiungibile: segnalato.
- [x] Test: il risultato non supera l'obiettivo. Commit.

### Task 30: ritaglia e ruota

- [ ] `app/tools/image-crop/`: riquadro libero e formati pronti, rotazione a 90°, usabile da tastiera. Commit.

### Task 31: JPG in PDF

- [ ] `app/tools/image-to-pdf/` con pdf-lib: più immagini, ordine delle pagine, A4 o dimensione dell'immagine, margini. Commit.

### Task 32: PDF in JPG

- [x] `app/tools/pdf-to-image/` con pdf.js (Apache-2.0): tutte le pagine o intervalli, ZIP. PDF protetto: messaggio specifico. Commit.

---

## Fase 2: video, audio e PDF

### Task 14: base per i media

**Files:** Create `app/core/storage.ts`, `app/core/media.ts`, test in browser.

**Interfaces: Produces**

```ts
export function createTempFile(ext: string): Promise<{ writable: WritableStream; finish(): Promise<File> }>
export function cleanTempFiles(): Promise<void>
export function ensureSpace(bytes: number): Promise<void>            // lancia 'no-space'
export function inspectMedia(file: File): Promise<{ duration: number; width?: number; height?: number; hasVideo: boolean; hasAudio: boolean; decodable: boolean }>
export function convertMedia(file: File, o: { format: 'mp4' | 'webm' | 'mov' | 'mkv' | 'mp3' | 'wav' | 'flac' | 'ogg'; video?: object | false; audio?: object | false; trim?: { start: number; end: number } }, onProgress: OnProgress): Promise<OutputFile>
export function writableFormats(): Promise<string[]>
```

- [ ] Test: i file temporanei vecchi si cancellano all'avvio, ma non quelli di un'altra scheda aperta (Web Locks); spazio insufficiente dà `no-space`; un AVI dà `unsupported`; un codec non leggibile risulta `decodable: false`.
- [ ] Commit `feat: base per i media`.

### Task 15: converti video

- [ ] `app/tools/video-convert/`. Uscita MP4 (predefinita), WebM, MOV, MKV; solo i formati che il browser sa scrivere. Se i codec sono già compatibili si copia senza ricodificare.
- [ ] Test: durata entro 0,1 s dall'originale; il video muto si converte. Commit.

### Task 16: comprimi video

- [ ] `app/tools/video-compress/`. Tre livelli o dimensione desiderata. **Produces** `bitrateFor(targetBytes, seconds, audioBitrate): number`.
- [ ] Test: 10 MB per 60 s con audio a 128 kbps, margine 5%; un obiettivo irrealizzabile viene segnalato prima di iniziare; il risultato non supera l'obiettivo. Commit.

### Task 17: taglia video

- [ ] `app/tools/video-trim/`. Due cursori e due campi tempo; taglio preciso ricodificando solo se serve.
- [ ] Test: da 1 s a 3 s dà 2 s ± 0,1; fine prima dell'inizio non è consentita; tutto usabile da tastiera. Commit.

### Task 18: video in GIF

- [ ] `app/tools/video-gif/` con gifenc. Predefiniti: 480 px, 12 fotogrammi al secondo, massimo 15 s iniziali modificabili.
- [ ] Test: numero di fotogrammi e larghezza corretti; intestazione `GIF89a`. Commit.

### Task 19: estrai audio

- [ ] `app/tools/audio-extract/`. MP3 (predefinito, 192 kbps), WAV, copia dell'originale.
- [ ] Test: durata corretta; il video senza audio dà `no-audio`. Commit.

### Task 20: converti audio

- [ ] `app/tools/audio-convert/`. MP3, WAV, FLAC, Ogg; più file. Aggiungere i codificatori Mediabunny solo dove il browser non basta.
- [ ] Test: ogni formato si riapre con la durata originale. Commit.

### Task 21: unisci e dividi PDF

- [ ] `app/tools/pdf-merge-split/`. Unire e riordinare; dividere per intervalli. **Produces** `parseRanges(input: string, pages: number): number[][]`.
- [ ] Test: `parseRanges('1-3, 5', 6)` → `[[1,2,3],[5]]`; `'4-2'` e `'9'` su 6 pagine danno errore vicino al campo; un PDF protetto dà `encrypted`; l'ordine delle pagine è corretto. Commit.
- [ ] Ripetere privacy, axe e offline su tutti i tool, poi pubblicare con l'ok dell'utente.

---

## Fase 3: AI

### Task 22: file grandi

**Files:** Create `app/core/assets.ts` e test. Modify `scripts/postbuild.ts`.

**Interfaces: Produces** `loadAsset(id: string, onProgress: OnProgress): Promise<ArrayBuffer>`, `isCached(id: string): Promise<boolean>`, `assetSize(id: string): number`

- [x] `postbuild` divide in parti da 20 MiB e scrive un manifesto con SHA-256.
- [x] Test: le parti ricomposte sono identiche; una parte alterata dà `download` e non entra in cache; dopo un'interruzione si riparte dalle parti già scaricate.
- [x] Conferma con dimensione oltre 10 MB. Commit.

### Task 23: rimuovi sfondo

- [ ] `app/tools/image-background/`, con U²-Netp (`u2netp.onnx`, release v0.0.0 di rembg), ingresso 320×320. Uscita PNG trasparente o colore pieno.
- [ ] Test: dimensioni invariate; angoli trasparenti e centro opaco sulla foto campione; funziona anche senza WebGPU, con avviso sui tempi. Commit.

### Task 24: upscaling immagine (tolto il 2026-12-31: risultati troppo artificiali)

- [ ] `app/tools/image-upscale/`. 2x (4x ridotto) e 4x, a riquadri di 256 px con 12 px di margine per lato. **Produces** `tiles(width, height, size, overlap)`.
- [ ] Test: i riquadri coprono ogni pixel; uscita esattamente 2x o 4x; nessuna giuntura visibile su un gradiente (differenza massima 3 su 255); trasparenza conservata; uscita oltre 100 megapixel dà `too-large` prima di iniziare. Commit.

### Task 25: controllo finale

- [x] Prova automatica con tastiera e zoom 200% su tutti i tool.
- [ ] Prova manuale (utente): `docs/prova-manuale.md`.
- [x] README con guida "Aggiungi un tool" provata creando un tool da zero.
- [x] Review dell'intero progetto, correzioni.
- [ ] Pubblicazione con l'ok dell'utente.
