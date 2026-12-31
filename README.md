# DrawerFile

Strumenti gratuiti per immagini, video, audio e PDF. Tutto gira nel browser: i file non lasciano il dispositivo.

**Il sito:** https://drawerfile.pages.dev

```bash
npm install
npm run dev
```

Serve la versione di Node scritta in `.node-version`. Verifiche: `npm run typecheck && npm test && npm run build && npm run test:e2e` (in locale le prove usano Edge). "Rimuovi sfondo" funziona solo nella build, non con `npm run dev`.

## Aggiungi un tool

Un tool è una cartella in `app/tools/<id>/` con tre file. Home, ricerca, pagine in italiano e inglese e prove automatiche lo trovano da sole: non c'è nessun elenco da aggiornare. Esempio completo, un tool che mette le foto in bianco e nero (`<id>` = `image-grayscale`):

**1. `meta.ts`**: nome, testi e formati accettati. `id` è uguale al nome della cartella, gli `slug` sono unici per lingua, `category` è `image`, `video`, `audio` o `pdf`.

```ts
import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'image-grayscale',
  category: 'image',
  accept: ['.jpg', '.jpeg', '.png', '.webp'], // minuscole, con il punto
  multiple: true, // più file insieme
  text: {
    it: {
      slug: 'immagine-bianco-e-nero',
      title: 'Immagine in bianco e nero',
      description: 'Togli i colori da foto JPG, PNG e WebP',
      action: 'Togli i colori',
      steps: ['Scegli una o più immagini', 'Decidi la qualità', 'Scarica il risultato'],
      faq: [{ q: 'La trasparenza resta?', a: 'No. Il risultato è un JPG con lo sfondo bianco.' }],
      keywords: ['foto', 'grigio', 'desatura'],
    },
    en: {
      slug: 'black-and-white-image',
      title: 'Black and white image',
      description: 'Remove the colors from JPG, PNG and WebP photos',
      action: 'Remove colors',
      steps: ['Choose one or more images', 'Pick the quality', 'Download the result'],
      faq: [{ q: 'Is transparency kept?', a: 'No. The result is a JPG with a white background.' }],
      keywords: ['photo', 'gray', 'desaturate'],
    },
  },
}
export default meta
```

**2. `Tool.tsx`**: le opzioni. La scelta dei file, l'avanzamento, gli errori e il download sono già nella pagina comune. Per le scelte singole c'è `app/components/Choices.tsx`, per i numeri `NumberInput.tsx`. Le esportazioni facoltative (`compare`, `reorder`, `ownPreview`, `assets`) sono spiegate in `app/core/tool-ui.ts`.

```tsx
import { Choices } from '../../components/Choices'
import type { Lang } from '../../core/types'

export type Options = { quality: 'high' | 'light' }
export const defaultOptions: Options = { quality: 'high' }

const text = {
  it: { quality: 'Qualità', high: 'Alta', light: 'Leggera' },
  en: { quality: 'Quality', high: 'High', light: 'Light' },
}

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  return <Choices name="quality" legend={t.quality} list={['high', 'light'] as const} current={value.quality} label={(v) => t[v]} pick={(quality) => onChange({ quality })} />
}
```

**3. `process.ts`**: il lavoro sui file. Gira in un worker, quindi niente `document` né `window`. `eachFile` elabora un file alla volta e segnala quelli che falliscono senza fermare gli altri. Per un errore previsto lancia `new ToolError('unreadable')`: i codici stanno in `app/core/types.ts`, i messaggi in `app/core/i18n.ts` e `app/routes/tool.tsx`.

```ts
import { renameTo } from '../../core/download'
import { eachFile } from '../../core/each-file'
import { decodeImage, encodeImage } from '../../core/image'
import type { ProcessFn } from '../../core/types'
import type { Options } from './Tool'

const process: ProcessFn<Options> = (files, { quality }, onProgress) =>
  eachFile(files, onProgress, async (file) => {
    const image = await decodeImage(file)
    const { data } = image
    for (let i = 0; i < data.length; i += 4) {
      data[i] = data[i + 1] = data[i + 2] = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
    }
    return { name: renameTo(file.name, 'jpg'), blob: await encodeImage(image, 'jpg', quality === 'high' ? 90 : 60) }
  })
export default process
```

**4. Prova.** Le verifiche qui sopra controllano già ogni tool: nessun file inviato, uso completo da tastiera, accessibilità, larghezza a zoom 200%. Se accetta solo formati nuovi, aggiungi un file piccolo in `tests/fixtures/` e la sua riga in `tests/e2e/samples.ts`. Per il risultato vero e proprio scrivi una prova in `tests/e2e/`, come `image-resize.spec.ts`.

Regole per ogni tool:
- i file dell'utente non lasciano mai il dispositivo: niente server, CDN o statistiche (la CSP blocca comunque gli altri siti);
- librerie solo con licenze compatibili con la MIT: con GPL o AGPL la build si ferma;
- file pubblicati di 25 MiB al massimo: motori e modelli più grandi vanno in `BIG_FILES` (`scripts/postbuild.ts`) e si leggono con `loadAsset` (`app/core/assets.ts`).

## Licenza

MIT. I componenti di altri autori sono elencati nella pagina Licenze del sito.
