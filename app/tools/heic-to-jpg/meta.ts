import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'heic-to-jpg',
  category: 'image',
  accept: ['.heic', '.heif'],
  multiple: true,
  text: {
    it: {
      slug: 'heic-in-jpg',
      title: 'HEIC in JPG',
      seoTitle: 'Convertire HEIC in JPG online gratis',
      description: 'Trasforma le foto HEIC dell’iPhone in JPG che si aprono ovunque',
      action: 'Converti in JPG',
      steps: ['Scegli una o più foto HEIC', 'Regola la qualità se serve', 'Scarica i JPG'],
      faq: [
        { q: 'Che cos’è un file HEIC?', a: 'È il formato con cui iPhone e iPad salvano le foto. Alcuni programmi e siti non lo aprono.' },
        { q: 'Le mie foto vengono caricate online?', a: 'No. Vengono convertite sul tuo dispositivo e non escono mai.' },
        { q: 'Posso convertire tante foto insieme?', a: 'Sì. Puoi scaricarle una per una o tutte in un file ZIP. Il limite è la memoria del tuo dispositivo.' },
      ],
      keywords: ['foto', 'iphone', 'ipad', 'apple', 'heif', 'jpeg'],
    },
    en: {
      slug: 'heic-to-jpg',
      title: 'HEIC to JPG',
      seoTitle: 'HEIC to JPG converter, free and online',
      description: 'Turn iPhone HEIC photos into JPGs that open everywhere',
      action: 'Convert to JPG',
      steps: ['Choose one or more HEIC photos', 'Adjust quality if needed', 'Download the JPGs'],
      faq: [
        { q: 'What is a HEIC file?', a: 'It is the format iPhone and iPad use to save photos. Some apps and websites cannot open it.' },
        { q: 'Are my photos uploaded?', a: 'No. They are converted on your device and never leave it.' },
        { q: 'Can I convert many photos at once?', a: 'Yes. Download them one by one or all in a ZIP file. The limit is your device’s memory.' },
      ],
      keywords: ['photo', 'iphone', 'ipad', 'apple', 'heif', 'jpeg'],
    },
  },
}
export default meta
