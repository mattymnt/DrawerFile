# Design: Phase 4, 17 more tools

Status: **approved** on 2026-12-31. Extends `2026-12-30-local-tool-suite-design.md`: goals, fixed rules, accessibility and tool page stay the same.

Legend: **[U]** decided by the user, **[C]** Claude's choice, can be changed.

## 1. Goal

Add everything that can reasonably be added, PDF editor first because it is the most requested. **[U]** From 15 to 32 tools, same promise: free, no limits, files never leave the device.

**Succeeds if:** someone fixes a wrong line in a PDF, signs it and saves it, on a phone too, without instructions.

**Fails if:** a "redacted" text can still be recovered, a tool damages a file without saying so, or the home page becomes a wall of cards.

## 2. The tools

Similar functions are grouped in one tool. **[U]**

### PDF

| Tool | What it does | How |
|---|---|---|
| **Edit PDF** (`pdf-edit`) | Section 3 | PDFium |
| **Organize pages** (`pdf-pages`) | Thumbnails: rotate, move, delete | PDFium, keeps bookmarks where possible |
| **Compress PDF** (`pdf-compress`) | Three levels: light, medium, strong | Images are shrunk and re-encoded as JPG; text and drawings stay as they are |
| **PDF password** (`pdf-password`) | Adds a password (AES-256) or removes a known one | PDFium. Doesn't guess lost passwords |
| **Extract images** (`pdf-images`) | All images of the document in a ZIP | Original JPGs untouched, the others as PNG |

### Video and audio

| Tool | What it does | How |
|---|---|---|
| **Join videos** (`video-join`) | Several videos one after the other, choosing the order | Every clip fitted into the first one's frame, with bars; silence where there is no audio. MP4 |
| **Rotate and crop video** (`video-crop`) | Rotate, flip, crop, resize | Mediabunny; the crop box is the one of "Crop and rotate" |
| **Video speed and loop** (`video-speed`) | 0.25x to 4x, repeated 1 to 20 times | Voice keeps its pitch |
| **Change video audio** (`video-audio`) | Removes the audio, replaces it or mixes in a track | The audio file is chosen in the options |
| **Trim audio** (`audio-trim`) | Start and end, with player | Options of "Trim video" |
| **Join audio** (`audio-join`) | Several files one after the other | MP3 or WAV |
| **Audio speed and loop** (`audio-speed`) | As for video | Same code |

### Images

| Tool | What it does | How |
|---|---|---|
| **Extract text, OCR** (`image-ocr`) | From images and scanned PDFs: text to copy or TXT, or a searchable PDF **[U]** | Tesseract, Italian and English |
| **QR code** (`image-qr`) | From a text or link: PNG and SVG | `uqr`. The only tool without a starting file |
| **Watermark** (`image-watermark`) | Text or logo; position, size, opacity, repeated or single; several images | Canvas |
| **Adjust colors** (`image-colors`) | Brightness, contrast, saturation, black and white, opacity | Our own pixel math, live preview |
| **Split image** (`image-split`) | Rows and columns, ZIP | Canvas |

## 3. PDF editor

Bar on top, page below, properties of the selected object under the bar. **[U]** One page at a time, with "previous" and "next".

```text
┌──────────────────────────────────┐
│ Select  Text  Image  Signature   │
│ Highlight  Draw  Redact   ↶ ↷  + │
├──────────────────────────────────┤
│ Size 12   Color ■   Delete       │
├──────────────────────────────────┤
│   ┌──────────────────────────┐   │
│   │  Invoice 4821            │   │
│   │  [The undersigned...   ] │   │
│   └──────────────────────────┘   │
│        ‹  Page 1 of 3  ›         │
├──────────────────────────────────┤
│          [ Save the PDF ]        │
└──────────────────────────────────┘
```

Functions, all chosen by the user **[U]**:

- **Rewrite a line.** Click a line, change it, confirm. The old text is really removed and the new one takes its place, color and size.
- **Add** text, images and a signature (drawn, typed or from an image). The signature is a picture, not a certified digital signature: the page says so. It is not saved after closing. **[C]**
- **Highlight and draw:** highlighter, free pen, rectangles, lines.
- **Fill in forms:** fields are filled on the page. Option "Make the fields no longer editable".
- **Redact:** removes the covered content from the file, and draws a black box in its place.

### Limits, stated in the interface or in the FAQ

- The rewritten line uses a similar font, not the identical one: PDFs contain only the letters already used, and reusing their font gives broken letters (tried). Arimo, Tinos and Cousine have the widths of Arial, Times and Courier. **[C]**
- Text doesn't flow to the next line. If the new line is wider than the page, the editor warns. **[C]**
- Text in scans is an image: it can be covered or redacted, not rewritten.
- Alphabets not in the three fonts (Arabic, Chinese, Japanese): the editor says so before saving, instead of writing squares.
- Any digital signature already in the PDF becomes invalid after saving: the editor warns on opening.

### Redaction is a promise

After saving, the tool reopens the result and checks that no text is left in the redacted areas. Where the engine can't cut the content cleanly (vector drawings, nested content), the whole page becomes an image, and the user is told. If the check still fails, no file is handed over. **[C]** Annotations and form fields under the box are removed too.

### Accessibility

- Every object is also in a list next to the page: selectable, editable and removable from the keyboard.
- Position and size with numeric fields or arrow keys, as an alternative to dragging (WCAG 2.5.7).
- Lines and form fields are real buttons and inputs over the page image, in reading order.
- A signature can be typed or uploaded: drawing is never the only way.

## 4. Home with 32 tools

Drawers with the most used. **[U]** Each category shows up to 6 tools, then "Show all: 11" opens the rest of that drawer. With a search, a chosen category or a loaded file, every matching tool is visible.

Shown first **[C]**:

- Images: Convert, Compress, Resize, Remove background, Crop and rotate, Extract text.
- Video: Convert, Compress, Trim, Join, Video to GIF, Rotate and crop.
- PDF: Edit, Merge and split, Compress, PDF to JPG, JPG to PDF, Organize pages.
- Audio: everything (5 tools).

The hidden links stay in the page's HTML, for search engines.

## 5. Approaches

### PDF engine

| Approach | Pros | Cons |
|---|---|---|
| **A. PDFium (`@embedpdf/pdfium`), chosen [C]** | One 4.6 MB engine for rewriting, forms, redaction, password, images and rendering. MIT, with PDFium under BSD/Apache | Low-level functions: memory to be freed by hand. The most useful ones exist only in EmbedPDF's version |
| B. pdf-lib + qpdf + pdf.js | pdf-lib and pdf.js are already here | None of them removes existing text: no rewriting and no real redaction |
| C. MuPDF | The most complete | AGPL: forbidden by the project rules |

pdf-lib and pdf.js stay in the current tools: rewriting them brings nothing to the user.

### Editor

| Approach | Pros | Cons |
|---|---|---|
| **Our own interface over PDFium, chosen [C]** | Our style, our accessibility, small | To be written |
| EmbedPDF's ready-made viewer | Many functions ready | Its editor page lists inline text editing as "coming soon"; accessibility and style not ours |

### Joining and speed

A single shared module reads clips frame by frame and rewrites their times, for video and audio. Mediabunny's ready-made conversion stays where it is enough: rotate, crop, replace audio, trim.

## 6. Architecture

```text
app/core/pdfium.ts      engine loading, memory, open, save, page objects
app/core/pdf-view.ts    worker client: page image, text lines, form fields (editor, thumbnails)
app/core/timeline.ts    clips one after the other, speed, repetition, silence
app/components/CropBox.tsx   extracted from image-crop, reused by video
public/pdf-fonts/       Arimo, Tinos, Cousine (OFL)
```

- **The `process.ts` contract doesn't change.** The editor's options are the list of edits; `process.ts` reopens the original and applies them. Undo works on the list.
- **Extra files in the options** (logo, audio track, signature): a `File` inside the options reaches the worker as is.
- **Small additions to the shared page [C]:** a tool without a starting file (QR); a tool that needs at least two files; "Add files" for tools where order matters; text result shown with "Copy".
- **PDFs with a password:** the other tools still refuse them, and the message now points to "PDF password".
- **Offline:** engine and fonts are saved on first use, like the others. OCR: engine and languages, about 8.5 MB (the engine is published in its 3.9 MB form), under the 10 MB that ask for confirmation.

## 7. Trials (2026-12-31)

Throwaway code outside the repository; Node 26 for PDF and OCR, Edge for video.

| Trial | Result |
|---|---|
| Rewriting with the PDF's own font | Broken letters: subset font, and one line made of up to 14 separate pieces |
| Removing the pieces and writing with a full font | Works, accents and € included |
| AES-256 password, added and removed | Works; pdf.js asks for the password and then opens the file |
| Compression, PDF with a 3000x2000 photo | 2,024,547 → 167,766 bytes, text intact |
| Structure-only compression (qpdf) | 0.1% saved: useless alone |
| Filling in a form | Works, "Niccolò Ře" included. Flattening leaves the empty field definitions: to be removed |
| Redacting half of an image | Pixels really erased, but the file goes from 2.0 to 5.8 MB: the image must be re-encoded |
| Invisible text for searchable PDFs | Works, found by pdf.js |
| OCR of a clean screenshot, Italian and English | 0.26 s, every word right |
| OCR in a worker under the site's CSP, Edge | Works with our own files, 0.6 s loading included. Languages must be loaded by address: passed as data they fail (bug in tesseract.js 7.0.0) |
| Join, speed, repeat, rotate, flip, crop, resize, replace audio | Right duration and size, 4 s clips |
| 60 s of audio at 0.5x, 1.5x, 2x (`@soundtouchjs/core`) | About 0.1 s, pitch unchanged (440 Hz) |

**Not tried yet:** OCR on photos and real scans; PDFs from Word, LibreOffice and scanners; Firefox, Safari and phones; long videos; redaction of vector drawings.

`OfflineAudioContext` doesn't exist in workers: resampling is done by Mediabunny.

## 8. New dependencies

| Package | License | Size |
|---|---|---|
| `@embedpdf/pdfium` | MIT; PDFium BSD-3-Clause and Apache-2.0 | 4.6 MB |
| `tesseract.js`, Italian and English data | Apache-2.0 (data packaged as MIT) | 3.9 + 1.7 + 3.0 MB |
| `@soundtouchjs/core` | MPL-2.0 | 76 kB |
| `uqr` | MIT | 79 kB unpacked |
| Arimo, Tinos, Cousine | OFL-1.1 | 5.4 MB in 12 files, only the used ones are downloaded |

All texts go in the Licenses page, including the PDFium file that the build doesn't pick up by itself today.

## 9. Left out, and why

| Tool | Reason |
|---|---|
| PDF to EPUB | Only simple texts come out well; columns, tables and notes come out in disorder. **[U]** |
| Text, JSON, CSV, XML, numbers, dates | Already well covered by OmniTools; excluded in the first design too. **[U]** |
| All-in-one image editor | Repeats crop, colors and watermark, which can already be used one after the other. **[U]** |
| Rotate, flip, resize video; loop; PDF forms; rotate PDF, as separate tools | Inside the grouped tools. **[U]** |
| Paragraphs that reflow in PDFs | PDFs contain positioned pieces of text, not paragraphs |
| Certified digital signature | Needs a certificate and usually an online service |
| Recovering a lost PDF password | Would mean forcing the protection |
| Reading QR codes | Not requested; phones do it with the camera |
| Upscaling, ffmpeg, YouTube | Already decided before |

## 10. Verification

As in the first design, plus:

- PDFs of different origin as fixtures: browser, Word, LibreOffice, scanner, form, rotated page.
- **Redaction:** the saved file is decompressed and searched byte by byte: the removed text must not be there. Same for rewritten lines.
- Compressed and edited PDFs are reopened with pdf.js, a different engine.
- Joined and sped-up media: duration, size, presence and pitch of the audio.
- Every new tool passes the shared tests: nothing sent, keyboard, 200% zoom, accessibility.

## 11. Order of work

PDF first. **[U]** Each phase ends with a publishable version; publishing needs the user's ok each time.

1. **4A: PDF engine and simple tools.** Compress, password, organize pages, extract images; home with drawers.
2. **4B: PDF editor, additions.** Text, images, signature, highlight, draw, forms.
3. **4C: PDF editor, existing content.** Rewrite lines, redact.
4. **4D: video and audio.** Seven tools.
5. **4E: images.** Five tools.

The editor is published after 4B already useful, and completed in 4C: both are part of the approved scope.

## 12. Left to the builder

Names of functions, exact compression values, icons, order of the FAQ, zoom steps, highlighter colors.
