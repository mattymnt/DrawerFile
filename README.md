# DrawerFile

Free tools for images, video, audio and PDF. Everything runs in the browser: files never leave the device.

**The site:** https://drawerfile.pages.dev (Italian and English)

```bash
npm install
npm run dev
```

You need the Node version written in `.node-version`. Checks: `npm run typecheck && npm test && npm run build && npm run test:e2e` (locally the tests use Edge). "Remove background" works only in the build, not with `npm run dev`.

## Add a tool

A tool is a folder in `app/tools/<id>/` with three files. Home, search, the Italian and English pages and the automated tests find it by themselves: there is no list to update. Full example, a tool that turns photos black and white (`<id>` = `image-grayscale`):

**1. `meta.ts`**: name, texts and accepted formats. `id` equals the folder name, `slug`s are unique per language, `category` is `image`, `video`, `audio` or `pdf`.

```ts
import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'image-grayscale',
  category: 'image',
  accept: ['.jpg', '.jpeg', '.png', '.webp'], // lowercase, with the dot
  multiple: true, // several files at once
  text: {
    it: {
      slug: 'immagine-bianco-e-nero',
      title: 'Immagine in bianco e nero',
      seoTitle: 'Immagine in bianco e nero online',
      description: 'Togli i colori da foto JPG, PNG e WebP',
      action: 'Togli i colori',
      steps: ['Scegli una o più immagini', 'Decidi la qualità', 'Scarica il risultato'],
      faq: [{ q: 'La trasparenza resta?', a: 'No. Il risultato è un JPG con lo sfondo bianco.' }],
      keywords: ['foto', 'grigio', 'desatura'],
    },
    en: {
      slug: 'black-and-white-image',
      title: 'Black and white image',
      seoTitle: 'Black and white image online',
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

**2. `Tool.tsx`**: the options. File choice, progress, errors and download are already in the shared page. For single choices there is `app/components/Choices.tsx`, for numbers `NumberInput.tsx`. The optional exports (`compare`, `reorder`, `ownPreview`, `assets`) are explained in `app/core/tool-ui.ts`.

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

**3. `process.ts`**: the work on the files. It runs in a worker, so no `document` or `window`. `eachFile` processes one file at a time and reports those that fail without stopping the others. For an expected error throw `new ToolError('unreadable')`: the codes are in `app/core/types.ts`, the messages in `app/core/i18n.ts` and `app/routes/tool.tsx`.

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

**4. Test.** The checks above already cover every tool: no file sent, full keyboard use, accessibility, width at 200% zoom. If it accepts only new formats, add a small file in `tests/fixtures/` and its line in `tests/e2e/samples.ts`. For the actual result write a test in `tests/e2e/`, like `image-resize.spec.ts`.

Rules for every tool:
- the user's files never leave the device: no server, CDN or analytics (the CSP blocks other sites anyway);
- only libraries with licenses compatible with MIT: with GPL or AGPL the build stops;
- published files of 25 MiB at most: larger engines and models go in `BIG_FILES` (`scripts/postbuild.ts`) and are read with `loadAsset` (`app/core/assets.ts`).

## License

MIT. Third-party components are listed on the site's Licenses page.
