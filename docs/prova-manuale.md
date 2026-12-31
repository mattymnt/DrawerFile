# Prove manuali prima di pubblicare

Le prove automatiche (Edge) coprono già, per ogni strumento: uso completo da tastiera a zoom 200%, contrasto e nomi dei controlli (axe), larghezza, nessun invio di file. Qui c'è solo quello che va provato a mano. Per ogni problema annota: strumento, dispositivo e browser, cosa hai fatto, cosa è successo.

## Avvio

`npm run build`, poi `node scripts/serve.mjs`, e apri http://127.0.0.1:4173/it/

## 1. NVDA (circa 20 minuti)

NVDA è gratuito: nvaccess.org. Usa Edge o Firefox. Tieni gli occhi lontani dallo schermo quando puoi.

- [ ] Home: con `H` si passa dai titoli, con `K` dai link. Scrivendo "pdf" nella ricerca viene letto "Strumenti trovati" con il numero.
- [ ] Apri "Comprimi immagine": viene letto il titolo della pagina nuova.
- [ ] Scegli due file: viene letto "File scelti, elenco".
- [ ] Con `Tab` arrivi alle opzioni: di ogni scelta senti gruppo, nome e se è selezionata.
- [ ] Avvia: senti "Sto lavorando", poi "Fatto". I pulsanti di download dicono il nome del file.
- [ ] "Ritaglia e ruota": i quattro cursori dicono nome e valore, e il riquadro si muove.
- [ ] "JPG in PDF" con tre immagini: "Sposta su/giù" dice la nuova posizione.
- [ ] "Taglia video": campi e cursori di inizio e fine si capiscono senza vedere.
- [ ] "Unisci e dividi PDF", intervallo `99`: l'errore viene letto da solo.
- [ ] Passa a "English": la voce cambia lingua.

## 2. Zoom (circa 5 minuti)

- [ ] Zoom del browser al 200% e al 400% su home, "Ritaglia e ruota" e "Taglia video": niente testo tagliato, niente scorrimento orizzontale.

## 3. Telefono vero

Il sito funziona solo con HTTPS o da `localhost`, quindi aprire l'indirizzo del PC dal Wi-Fi non basta.

- **Android, anche subito:** attiva il debug USB, collega il telefono, sul PC apri `chrome://inspect/#devices`, "Port forwarding", porta `4173` verso `127.0.0.1:4173`. Sul telefono apri `localhost:4173/it/`.
- **iPhone (serve Safari 26 o più recente per i video):** dopo la prima pubblicazione, sull'indirizzo di anteprima di Cloudflare.

Prove:
- [ ] Una foto appena scattata: "Converti", "Comprimi", "Ridimensiona". Orientamento e colori giusti.
- [ ] iPhone: una foto HEIC vera in "HEIC in JPG", confrontando i colori con l'originale.
- [ ] "Ritaglia e ruota": trascina gli angoli con il dito, la pagina non scorre.
- [ ] Un video girato con il telefono (almeno 1 minuto): "Comprimi", "Taglia", "Estrai audio".
- [ ] "Rimuovi sfondo" con una persona e con un animale (capelli, pelo).
- [ ] Il file scaricato si trova e si apre.
- [ ] Modalità aereo dopo aver usato uno strumento: la pagina si riapre e lo strumento funziona.

## 4. Altri browser e file veri sul PC

- [ ] Firefox: uno strumento per categoria.
- [ ] Un video grande (oltre 1 GB) in "Converti video" e "Comprimi video": finisce, e la memoria non esplode.
- [ ] Un video HEVC o HDR da iPhone: si converte, oppure l'errore è chiaro.
- [ ] Un PDF scansionato in "PDF in JPG": le pagine non sono vuote.
- [ ] Un PDF con moduli o segnalibri in "Unisci e dividi": quello che si perde è accettabile.
