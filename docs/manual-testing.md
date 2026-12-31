# Manual tests before publishing

The automated tests (Edge) already cover, for every tool: full keyboard use at 200% zoom, contrast and control names (axe), width, no file sent. Only what must be tried by hand is here. For each problem note: tool, device and browser, what you did, what happened.

## Start

`npm run build`, then `node scripts/serve.mjs`, and open http://127.0.0.1:4173/it/

The quoted names below are those of the Italian interface.

## 1. NVDA (about 20 minutes)

NVDA is free: nvaccess.org. Use Edge or Firefox. Keep your eyes off the screen when you can.

- [ ] Home: `H` moves through headings, `K` through links. Typing "pdf" in the search, "Strumenti trovati" (tools found) is read with the number.
- [ ] Open "Comprimi immagine": the new page title is read.
- [ ] Choose two files: "File scelti, elenco" (chosen files, list) is read.
- [ ] With `Tab` you reach the options: for each choice you hear group, name and whether it is selected.
- [ ] Start: you hear "Sto lavorando" (working), then "Fatto" (done). The download buttons say the file name.
- [ ] "Ritaglia e ruota" (crop and rotate): the four sliders say name and value, and the box moves.
- [ ] "JPG in PDF" with three images: "Sposta su/giù" (move up/down) says the new position.
- [ ] "Taglia video" (trim video): start and end fields and sliders make sense without seeing.
- [ ] "Unisci e dividi PDF" (merge and split), range `99`: the error is read by itself.
- [ ] Switch to "English": the voice changes language.

## 2. Zoom (about 5 minutes)

- [ ] Browser zoom at 200% and 400% on home, "Ritaglia e ruota" and "Taglia video": no cut text, no horizontal scrolling.

## 3. Real phone

The site works only over HTTPS or from `localhost`, so opening the PC's address over Wi-Fi is not enough.

- **Android, also right away:** enable USB debugging, connect the phone, on the PC open `chrome://inspect/#devices`, "Port forwarding", port `4173` to `127.0.0.1:4173`. On the phone open `localhost:4173/it/`.
- **iPhone (Safari 26 or later needed for video):** on the public site.

Tests:
- [ ] A photo just taken: "Converti", "Comprimi", "Ridimensiona". Right orientation and colors.
- [ ] iPhone: a real HEIC photo in "HEIC in JPG", comparing colors with the original.
- [ ] "Ritaglia e ruota": drag the corners with a finger, the page does not scroll.
- [ ] A video shot with the phone (at least 1 minute): "Comprimi", "Taglia", "Estrai audio".
- [ ] "Rimuovi sfondo" (remove background) with a person and with an animal (hair, fur).
- [ ] The downloaded file can be found and opened.
- [ ] Airplane mode after using a tool: the page reopens and the tool works.

## 4. Other browsers and real files on the PC

- [ ] Firefox: one tool per category.
- [ ] A large video (over 1 GB) in "Converti video" and "Comprimi video": it finishes, and memory does not blow up.
- [ ] An HEVC or HDR video from an iPhone: it converts, or the error is clear.
- [ ] A scanned PDF in "PDF in JPG": pages are not empty.
- [ ] A PDF with forms or bookmarks in "Unisci e dividi": what gets lost is acceptable.
