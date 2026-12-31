# DrawerFile: local tool suite

Free, open source static site with tools for images, video, audio and PDF. Everything runs in the browser.

@HANDOFF.md

## Fixed rules
- The user's files never leave the device: no server, external CDN or analytics.
- Free hosting: static files only, 25 MiB per file at most (Cloudflare Pages).
- WCAG 2.2 AA accessibility; site texts in Italian and English.
- MIT license: don't add GPL or AGPL dependencies.
- One tool = one folder in `app/tools/<id>/`.
- Code, comments, test names and documentation are in English.

## Stack
TypeScript, Vite, React Router (`ssr: false` + `prerender`), Tailwind, shadcn/ui, Mediabunny, ONNX Runtime Web, pdf-lib, pdf.js.

## Commands
`npm run dev`, `npm run build`, `npm test`, `npm run test:e2e`, `npm run typecheck`.
