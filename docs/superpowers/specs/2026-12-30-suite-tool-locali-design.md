# Design: suite di tool gratuiti e locali

Stato: **approvato** il 2026-12-30, aggiornato con i risultati delle prove. Data: 2026-12-30. Nome del prodotto: da scegliere.

Legenda: **[U]** deciso dall'utente, **[C]** scelta di Claude, correggibile.

## 1. Obiettivo

Un sito gratuito e open source con strumenti di uso quotidiano per file immagine, video, audio e PDF. **[U]**

- Nessun limite, watermark, registrazione o pubblicità. **[U]**
- I file non lasciano mai il dispositivo. **[U]**
- Bello, funzionale e accessibile a tutti. **[U]**
- Ospitato su un hosting gratuito. **[U]**
- Facile da estendere dalla community. **[U]**

Pubblico: persone non tecniche, su computer o telefono. **[C]**

**Riuscito se:** chi arriva per la prima volta converte un file senza leggere istruzioni, e lo può fare anche con la sola tastiera o con uno screen reader.

**Fallito se:** un file viene inviato in rete, serve un server a pagamento, oppure i tool sono tanti ma mediocri.

### Fuori dalla prima versione

- Download da YouTube e simili: vietato dalle regole del Chrome Web Store e impossibile da un sito senza server.
- Estensione browser: progetto separato, dopo il sito ("Salva immagine come PNG/JPG/WebP").
- Upscaling video: solo dopo una prova di velocità.
- App desktop, account, statistiche di utilizzo.
- Tool di testo, JSON e simili: già ben coperti da OmniTools.

## 2. Approcci valutati

| Approccio | Pro | Contro |
|---|---|---|
| **A. React statico (scelto) [U]** | Il file trascinato resta disponibile passando dalla home al tool; pagine leggibili dai motori di ricerca; riuso del codice React di OmniTools | Un po' più di JavaScript iniziale |
| B. Astro | Pagine leggerissime | Il file si perde cambiando pagina |
| C. Next.js statico | Molto diffuso | I vantaggi sono lato server, qui assente |

## 3. Hosting gratuito

Scelta: **Cloudflare Pages**, con indirizzo gratuito `*.pages.dev`. **[C]**

| Hosting | Limiti rilevanti del piano gratuito | Esito |
|---|---|---|
| Cloudflare Pages | Richieste ai file statici gratuite e illimitate; 25 MiB per file; 20.000 file; 500 build al mese; header personalizzati | Scelto |
| Vercel Hobby | 100 GB di traffico inclusi: circa 900 download di un modello AI da 109 MB | Scartato |
| GitHub Pages | Limite indicativo di 100 GB al mese; niente header personalizzati | Scartato |

Conseguenze sul progetto:

- **Solo file statici**, nessuna funzione server. Il sito si può spostare altrove senza riscriverlo.
- **File sopra 25 MiB divisi in parti** durante la build e ricomposti nel browser, con controllo di integrità (SHA-256). La build fallisce se un file supera il limite.
- **Pesi scaricati solo quando servono.** La home non carica alcun motore di elaborazione.
- Prima di scaricare oltre 10 MB l'interfaccia indica la dimensione e chiede conferma. Il file resta poi in cache.

## 4. I 12 tool

| # | Tool | Tecnologia | Note |
|---|---|---|---|
| 1 | Converti immagine | API del browser, jSquash, libheif | Legge anche HEIC; scrive PNG, JPG, WebP, AVIF |
| 2 | Comprimi immagine | jSquash | Confronto prima/dopo e dimensione risultante |
| 3 | Ridimensiona immagine | API del browser | Pixel, percentuale, formati pronti |
| 4 | Rimuovi sfondo | ONNX Runtime Web + modello AI | Modello U²-Netp, 4,4 MB |
| 5 | Upscaling immagine | ONNX Runtime Web + Real-ESRGAN general x4v3 | **Tolto** (2026-12-31): risultati troppo artificiali |
| 6 | Converti video | Mediabunny | MP4, WebM, MOV, MKV |
| 7 | Comprimi video | Mediabunny | Qualità in tre livelli o dimensione desiderata |
| 8 | Taglia video | Mediabunny | Anteprima con inizio e fine |
| 9 | Video in GIF | Mediabunny + gifenc | Durata, larghezza, fotogrammi al secondo |
| 10 | Estrai audio | Mediabunny | MP3, WAV o copia dell'originale |
| 11 | Converti audio | Mediabunny | MP3, WAV, FLAC, Ogg |
| 12 | Unisci e dividi PDF | pdf-lib | Riordino delle pagine, anche da tastiera |

I tool 1, 2, 3 e 11 accettano più file insieme e li restituiscono anche in un unico ZIP. **[C]**

**Niente ffmpeg nella prima versione [C].** Pesa 33 MB, è molto più lento e ha licenza GPL. Costo: AVI, WMV e FLV non sono supportati e l'utente riceve un messaggio chiaro. Si aggiunge dopo se vengono richiesti.

## 5. Esperienza

### Home

```text
┌──────────────────────────────────────────────────┐
│ Nome                       IT/EN   Tema   GitHub │
│                                                  │
│   Trascina un file, o cerca uno strumento        │
│   ┌──────────────────────────────────────────┐   │
│   │ Cerca: "heic", "mp3", "pdf"...           │   │
│   └──────────────────────────────────────────┘   │
│   I file restano sul tuo dispositivo.            │
│                                                  │
│   Tutti   Immagini   Video   Audio   PDF         │
│   [Converti immagine] [Comprimi] [Ridimensiona]  │
│   [Rimuovi sfondo]    [Upscaling] ...            │
└──────────────────────────────────────────────────┘
```

- Lasciando un file sulla home restano visibili solo i tool compatibili. Scelto il tool, il file è già caricato.
- La ricerca conosce sinonimi e formati in entrambe le lingue: "heic" trova Converti immagine.

### Pagina di un tool

Ogni pagina ha gli stessi stati, sempre nella stessa posizione:

1. **Vuoto:** titolo, una frase, area di rilascio, pulsante "Scegli file", formati accettati.
2. **Pronto:** anteprima, opzioni con valori già sensati, un solo pulsante principale.
3. **In corso:** percentuale reale quando disponibile, fase attuale, Annulla.
4. **Finito:** risultato, dimensione prima e dopo, "Scarica", "Altro file".
5. **Errore:** cosa è successo e cosa fare, senza codici tecnici. File e opzioni restano.

Sotto lo strumento: tre passaggi essenziali e poche domande frequenti.

### Lingue e tema

- Italiano e inglese dal primo giorno, con pagine separate (`/it/...`, `/en/...`). La radice manda alla lingua del browser, con inglese come riserva.
- Tema chiaro, scuro o come il sistema.

### Aspetto

Tailwind e shadcn/ui, con carattere e palette propri, serviti dal nostro sito. Lo stile si decide **insieme all'utente con dei mockup** prima di costruire l'interfaccia.

## 6. Accessibile a tutti

Riferimento: **WCAG 2.2 livello AA**. **[C]**

- Tutto utilizzabile da tastiera, focus sempre visibile. Ogni trascinamento ha un'alternativa con pulsanti.
- Avanzamento, fine ed errori annunciati agli screen reader, senza ripetere ogni punto percentuale.
- Contrasto AA in entrambi i temi; mai informazioni date solo dal colore.
- Aree toccabili di almeno 44 px, zoom fino al 200%, layout da 320 px.
- Animazioni ridotte se il sistema lo chiede.
- Linguaggio semplice: "Qualità", non "bitrate". I dettagli tecnici stanno in "Opzioni avanzate".
- **Dispositivi modesti:** senza WebGPU i tool AI usano il processore, con un avviso sui tempi. Se una funzione manca del tutto, la pagina lo dice prima che l'utente carichi il file.

Browser: ultime due versioni di Chrome, Edge, Firefox e Safari, anche su telefono. Non tutti hanno gli stessi codec: ogni tool controlla quelli presenti e mostra solo i formati possibili.

## 7. Architettura

TypeScript, Vite, React Router con `ssr: false` e `prerender` di tutte le pagine.

```text
app/
  tools/<id>/
    meta.ts        nome, testi IT/EN, categoria, formati, parole chiave
    Tool.tsx       opzioni e anteprima specifiche
    process.ts     elaborazione, senza interfaccia
    process.test.ts
  core/            registro dei tool, worker, download, cache dei modelli
  components/      area di rilascio, avanzamento, risultato, layout
  routes/          home e pagina generica del tool
```

- **Registro automatico:** le cartelle in `tools/` vengono raccolte alla build. Home, ricerca, pagine e sitemap derivano da `meta.ts`. Per un tool nuovo basta la sua cartella.
- **Contratto di `process.ts`:** riceve file, opzioni e funzione di avanzamento; restituisce uno o più file.
- **Web Worker:** l'elaborazione non blocca la pagina. Annulla chiude il worker.
- **File grandi:** lettura a pezzi. I risultati video si scrivono nello spazio privato del browser (OPFS), non in memoria, e si cancellano dopo l'uso e alla visita successiva. Se lo spazio non basta, l'utente lo sa prima di iniziare.
- **Offline:** l'app è installabile. Un service worker conserva la struttura del sito e i motori già usati.

## 8. Privacy e sicurezza

- Content-Security-Policy con connessioni consentite solo verso il sito stesso. Le pagine generate contengono piccoli script in linea: la build ne calcola gli hash e li scrive in un tag `meta` di ogni pagina, perché una riga di header su Cloudflare non supera i 2.000 caratteri.
- Header di isolamento (COOP e COEP) per usare più processori con WebAssembly.
- Librerie, caratteri e modelli serviti dal sito: nessuna CDN esterna, nessuna statistica.
- Nomi e contenuti dei file sono trattati come dati non fidati. Gli SVG si mostrano solo come immagini.
- Un test automatico usa ogni tool e fallisce se parte una richiesta verso altri siti o se un file viene inviato.

Il testo pubblico dirà che i file non vengono caricati e che il codice è verificabile. L'hosting vede comunque le normali visite alle pagine: la pagina Privacy lo dichiara.

## 9. Licenze

Codice del progetto: **MIT**. **[C]** Il codice preso da OmniTools (MIT) mantiene la nota di copyright. Una pagina "Licenze" elenca le dipendenze.

| Componente | Licenza | Uso |
|---|---|---|
| Mediabunny | MPL-2.0 | Sì |
| pdf-lib, gifenc, ONNX Runtime Web | MIT | Sì |
| Real-ESRGAN general x4v3 | BSD-3-Clause | Sì |
| libheif | LGPL-3.0 | Sì, come file separato e sostituibile |
| jSquash | Apache-2.0 | Sì |
| U²-Netp, 4,4 MB | Apache-2.0 | Sì, per lo sfondo |
| BiRefNet lite, 109 MB | MIT | **No**: esaurisce la memoria del browser (sezione 9.1) |
| @imgly/background-removal (usato da OmniTools) | AGPL-3.0 | **No**, incompatibile con la scelta MIT |
| RMBG-1.4 | Licenza propria BRIA | **No** |

### 9.1 Risultati delle prove (2026-12-30)

PC: Ryzen 5 5600, Radeon RX 6600, 16 GB di RAM, Edge. Altri browser e telefoni non ancora provati.

| Prova | Con scheda video | Solo processore |
|---|---|---|
| Sfondo, U²-Netp | 1,4 s la prima immagine, poi 0,08 s | 0,4-0,7 s |
| Upscaling 4x, 1024 → 4096 px, a riquadri di 256 | 2,4 s (versione a 16 bit, 2,3 MB) | circa 30 s, stimati da 3 riquadri su 16 |
| Sfondo, BiRefNet lite a 1024 px | Fallito | Fallito |
| Video da 2,5 GB e 5 minuti, 1080p → 720p su OPFS | 54 s, pagina a 261 MB di memoria | Non provato |

BiRefNet lite usa prima troppi buffer per WebGPU (17 su 16). Corretto quello, esaurisce la memoria di WebAssembly.
Il motore WebGPU di ONNX Runtime pesa circa 27 MB: la divisione dei file resta necessaria.
Il modello per l'upscaling si ricava dai pesi ufficiali Real-ESRGAN `realesr-general-x4v3.pth` (v0.2.5.0), convertiti in ONNX a 16 bit.

## 10. Verifica

- Test unitari per ogni `process.ts`, con piccoli file veri e controllo del risultato (formato, dimensioni, durata).
- Test Playwright del percorso completo su Chromium, Firefox e WebKit.
- Controllo automatico di accessibilità su tutte le pagine e in entrambi i temi, più una prova manuale con tastiera e NVDA.
- Obiettivi Lighthouse su telefono: accessibilità 100, prestazioni almeno 90 sulla home.
- I controlli girano su GitHub Actions a ogni modifica.

## 11. Ordine dei lavori

Ogni fase finisce con una versione pubblicabile.

1. **Prove usa e getta:** sfondo e upscaling sul PC dell'utente (velocità e qualità dei modelli); conversione di un video da oltre 2 GB.
2. **Stile:** mockup di home e pagina tool, scelta dell'utente.
3. **Base + tool 1-3.** Prima pubblicazione.
4. **Video, audio e PDF:** tool 6-12.
5. **AI:** tool 4-5.
6. **Dopo:** estensione, upscaling video, altri tool.

## 12. Da decidere insieme

- Nome del prodotto (serve prima della pubblicazione).
- Stile visivo (fase 2).

Restano a chi costruisce: nomi interni, dettagli dei componenti, versioni delle librerie, dimensione dei riquadri per l'upscaling.
