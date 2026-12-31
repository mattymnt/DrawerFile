# Design: suite of free, local tools

Status: **approved** on 2026-12-30, updated with the results of the trials. Date: 2026-12-30. Product name: to be chosen.

Legend: **[U]** decided by the user, **[C]** Claude's choice, can be changed.

## 1. Goal

A free, open source site with everyday tools for image, video, audio and PDF files. **[U]**

- No limits, watermarks, sign-up or ads. **[U]**
- Files never leave the device. **[U]**
- Good looking, functional and accessible to everyone. **[U]**
- Hosted on a free hosting service. **[U]**
- Easy for the community to extend. **[U]**

Audience: non-technical people, on computer or phone. **[C]**

**Succeeds if:** a first-time visitor converts a file without reading instructions, and can also do it with only the keyboard or a screen reader.

**Fails if:** a file is sent over the network, a paid server is needed, or the tools are many but mediocre.

### Out of the first version

- Downloading from YouTube and similar: forbidden by the Chrome Web Store rules and impossible from a site without a server.
- Browser extension: separate project, after the site ("Save image as PNG/JPG/WebP").
- Video upscaling: only after a speed trial.
- Desktop app, accounts, usage analytics.
- Text, JSON and similar tools: already well covered by OmniTools.

## 2. Approaches considered

| Approach | Pros | Cons |
|---|---|---|
| **A. Static React (chosen) [U]** | The dragged file stays available going from the home page to the tool; pages readable by search engines; reuse of OmniTools' React code | A bit more initial JavaScript |
| B. Astro | Very light pages | The file is lost on page change |
| C. Static Next.js | Widely used | Its advantages are server side, absent here |

## 3. Free hosting

Choice: **Cloudflare Pages**, with a free `*.pages.dev` address. **[C]**

| Hosting | Relevant free plan limits | Outcome |
|---|---|---|
| Cloudflare Pages | Free and unlimited requests to static files; 25 MiB per file; 20,000 files; 500 builds a month; custom headers | Chosen |
| Vercel Hobby | 100 GB of traffic included: about 900 downloads of a 109 MB AI model | Rejected |
| GitHub Pages | Soft limit of 100 GB a month; no custom headers | Rejected |

Consequences for the project:

- **Static files only**, no server functions. The site can be moved elsewhere without rewriting it.
- **Files over 25 MiB split into parts** during the build and reassembled in the browser, with integrity check (SHA-256). The build fails if a file exceeds the limit.
- **Weights downloaded only when needed.** The home page loads no processing engine.
- Before downloading more than 10 MB the interface shows the size and asks for confirmation. The file then stays cached.

## 4. The 12 tools

| # | Tool | Technology | Notes |
|---|---|---|---|
| 1 | Convert image | Browser APIs, jSquash, libheif | Also reads HEIC; writes PNG, JPG, WebP, AVIF |
| 2 | Compress image | jSquash | Before/after comparison and resulting size |
| 3 | Resize image | Browser APIs | Pixels, percentage, preset formats |
| 4 | Remove background | ONNX Runtime Web + AI model | U²-Netp model, 4.4 MB |
| 5 | Image upscaling | ONNX Runtime Web + Real-ESRGAN general x4v3 | **Removed** (2026-12-31): results too artificial |
| 6 | Convert video | Mediabunny | MP4, WebM, MOV, MKV |
| 7 | Compress video | Mediabunny | Quality in three levels or target size |
| 8 | Trim video | Mediabunny | Preview with start and end |
| 9 | Video to GIF | Mediabunny + gifenc | Duration, width, frames per second |
| 10 | Extract audio | Mediabunny | MP3, WAV or copy of the original |
| 11 | Convert audio | Mediabunny | MP3, WAV, FLAC, Ogg |
| 12 | Merge and split PDF | pdf-lib | Page reordering, also from the keyboard |

Tools 1, 2, 3 and 11 accept several files at once and also return them in a single ZIP. **[C]**

**No ffmpeg in the first version [C].** It weighs 33 MB, is much slower and is GPL licensed. Cost: AVI, WMV and FLV are not supported and the user gets a clear message. It will be added later if requested.

## 5. Experience

### Home

```text
┌──────────────────────────────────────────────────┐
│ Name                    IT/EN   Theme     GitHub │
│                                                  │
│   Drop a file, or search for a tool              │
│   ┌──────────────────────────────────────────┐   │
│   │ Search: "heic", "mp3", "pdf"...          │   │
│   └──────────────────────────────────────────┘   │
│   Your files stay on your device.                │
│                                                  │
│   All   Images   Video   Audio   PDF             │
│   [Convert image]     [Compress]  [Resize]       │
│   [Remove background] [Upscaling] ...            │
└──────────────────────────────────────────────────┘
```

- Dropping a file on the home page leaves only the compatible tools visible. Once a tool is chosen, the file is already loaded.
- Search knows synonyms and formats in both languages: "heic" finds Convert image.

### Tool page

Every page has the same states, always in the same place:

1. **Empty:** title, one sentence, drop area, "Choose file" button, accepted formats.
2. **Ready:** preview, options with sensible values already set, a single main button.
3. **Running:** real percentage when available, current stage, Cancel.
4. **Finished:** result, size before and after, "Download", "Another file".
5. **Error:** what happened and what to do, without technical codes. File and options stay.

Below the tool: three essential steps and a few frequently asked questions.

### Languages and theme

- Italian and English from day one, with separate pages (`/it/...`, `/en/...`). The root sends to the browser language, with English as fallback.
- Light, dark or system theme.

### Look

Tailwind and shadcn/ui, with our own typeface and palette, served from our site. The style is decided **together with the user using mockups** before building the interface.

## 6. Accessible to everyone

Reference: **WCAG 2.2 level AA**. **[C]**

- Everything usable from the keyboard, focus always visible. Every drag has an alternative with buttons.
- Progress, completion and errors announced to screen readers, without repeating every percentage point.
- AA contrast in both themes; never information given by color alone.
- Touch targets of at least 44 px, zoom up to 200%, layout from 320 px.
- Reduced animations if the system asks for it.
- Plain language: "Quality", not "bitrate". Technical details go under "Advanced options".
- **Modest devices:** without WebGPU the AI tools use the processor, with a warning about timing. If a feature is missing entirely, the page says so before the user loads the file.

Browsers: last two versions of Chrome, Edge, Firefox and Safari, on phones too. Not all have the same codecs: every tool checks the ones present and shows only the possible formats.

## 7. Architecture

TypeScript, Vite, React Router with `ssr: false` and `prerender` of all pages.

```text
app/
  tools/<id>/
    meta.ts        name, IT/EN texts, category, formats, keywords
    Tool.tsx       specific options and preview
    process.ts     processing, without interface
    process.test.ts
  core/            tool registry, worker, download, model cache
  components/      drop area, progress, result, layout
  routes/          home and generic tool page
```

- **Automatic registry:** the folders in `tools/` are collected at build time. Home, search, pages and sitemap derive from `meta.ts`. A new tool only needs its folder.
- **`process.ts` contract:** receives files, options and a progress function; returns one or more files.
- **Web Worker:** processing doesn't block the page. Cancel closes the worker.
- **Large files:** read in chunks. Video results are written to the browser's private storage (OPFS), not to memory, and are deleted after use and on the next visit. If there isn't enough space, the user knows before starting.
- **Offline:** the app is installable. A service worker keeps the site shell and the engines already used.

## 8. Privacy and security

- Content-Security-Policy allowing connections only to the site itself. The generated pages contain small inline scripts: the build computes their hashes and writes them in a `meta` tag on every page, because a header line on Cloudflare can't exceed 2,000 characters.
- Isolation headers (COOP and COEP) to use several processors with WebAssembly.
- Libraries, fonts and models served by the site: no external CDN, no analytics.
- File names and contents are treated as untrusted data. SVGs are shown only as images.
- An automated test uses every tool and fails if a request goes to other sites or a file is sent.

The public text will say that files are not uploaded and that the code can be checked. The hosting provider still sees normal page visits: the Privacy page says so.

## 9. Licenses

Project code: **MIT**. **[C]** Code taken from OmniTools (MIT) keeps the copyright notice. A "Licenses" page lists the dependencies.

| Component | License | Used |
|---|---|---|
| Mediabunny | MPL-2.0 | Yes |
| pdf-lib, gifenc, ONNX Runtime Web | MIT | Yes |
| Real-ESRGAN general x4v3 | BSD-3-Clause | Yes |
| libheif | LGPL-3.0 | Yes, as a separate, replaceable file |
| jSquash | Apache-2.0 | Yes |
| U²-Netp, 4.4 MB | Apache-2.0 | Yes, for backgrounds |
| BiRefNet lite, 109 MB | MIT | **No**: runs out of browser memory (section 9.1) |
| @imgly/background-removal (used by OmniTools) | AGPL-3.0 | **No**, incompatible with the MIT choice |
| RMBG-1.4 | BRIA's own license | **No** |

### 9.1 Trial results (2026-12-30)

PC: Ryzen 5 5600, Radeon RX 6600, 16 GB of RAM, Edge. Other browsers and phones not tried yet.

| Trial | With graphics card | Processor only |
|---|---|---|
| Background, U²-Netp | 1.4 s the first image, then 0.08 s | 0.4-0.7 s |
| 4x upscaling, 1024 → 4096 px, 256 tiles | 2.4 s (16-bit version, 2.3 MB) | about 30 s, estimated from 3 tiles out of 16 |
| Background, BiRefNet lite at 1024 px | Failed | Failed |
| 2.5 GB, 5 minute video, 1080p → 720p on OPFS | 54 s, page at 261 MB of memory | Not tried |

BiRefNet lite first uses too many buffers for WebGPU (17 out of 16). Once that is fixed, it runs out of WebAssembly memory.
ONNX Runtime's WebGPU engine weighs about 27 MB: file splitting is still needed.
The upscaling model is obtained from the official Real-ESRGAN weights `realesr-general-x4v3.pth` (v0.2.5.0), converted to 16-bit ONNX.

## 10. Verification

- Unit tests for every `process.ts`, with small real files and a check of the result (format, size, duration).
- Playwright tests of the full path on Chromium, Firefox and WebKit.
- Automated accessibility check on all pages and in both themes, plus a manual test with keyboard and NVDA.
- Mobile Lighthouse targets: accessibility 100, performance at least 90 on the home page.
- Checks run on GitHub Actions on every change.

## 11. Order of work

Each phase ends with a publishable version.

1. **Throwaway trials:** background and upscaling on the user's PC (model speed and quality); converting a video over 2 GB.
2. **Style:** mockups of home and tool page, user's choice.
3. **Base + tools 1-3.** First publication.
4. **Video, audio and PDF:** tools 6-12.
5. **AI:** tools 4-5.
6. **Later:** extension, video upscaling, other tools.

## 12. To decide together

- Product name (needed before publication).
- Visual style (phase 2).

Left to the builder: internal names, component details, library versions, tile size for upscaling.
