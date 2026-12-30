# Suite di tool locali (nome da scegliere)

Sito statico, gratuito e open source, con tool per immagini, video, audio e PDF. Tutto gira nel browser.

@HANDOFF.md

## Regole fisse
- I file dell'utente non lasciano mai il dispositivo: nessun server, CDN esterna o statistica.
- Hosting gratuito: solo file statici, massimo 25 MiB per file (Cloudflare Pages).
- Accessibilità WCAG 2.2 AA; testi in italiano e inglese.
- Licenza MIT: non aggiungere dipendenze GPL o AGPL.
- Un tool = una cartella in `app/tools/<id>/`.

## Stack previsto
TypeScript, Vite, React Router (`ssr: false` + `prerender`), Tailwind, shadcn/ui, Mediabunny, ONNX Runtime Web, pdf-lib.

## Comandi
`npm run dev`, `npm run build`, `npm test`, `npm run test:e2e`, `npm run typecheck`.
