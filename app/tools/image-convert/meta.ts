import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'image-convert',
  category: 'image',
  accept: ['.heic', '.heif', '.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.bmp'],
  multiple: true,
  top: 1,
  text: {
    it: {
      slug: 'converti-immagine',
      title: 'Converti immagine',
      seoTitle: 'Convertire immagini in JPG, PNG, WebP, AVIF',
      description: 'Trasforma foto HEIC, JPG, PNG e WebP in JPG, PNG, WebP o AVIF',
      action: 'Converti',
      steps: ['Scegli una o più foto', 'Decidi formato e qualità', 'Scarica il risultato'],
      faq: [
        { q: 'Le mie foto vengono caricate online?', a: 'No. Vengono convertite sul tuo dispositivo e non escono mai.' },
        { q: 'C’è un limite di file?', a: 'No. Il limite è la memoria del tuo dispositivo.' },
        { q: 'La posizione GPS resta nella foto?', a: 'No. Il file convertito viene riscritto da zero: posizione, data di scatto e altri metadati non passano.' },
      ],
      keywords: ['foto', 'iphone', 'heic in jpg', 'png in jpg', 'formato'],
    },
    en: {
      slug: 'convert-image',
      title: 'Convert image',
      seoTitle: 'Image converter to JPG, PNG, WebP and AVIF',
      description: 'Turn HEIC, JPG, PNG and WebP photos into JPG, PNG, WebP or AVIF',
      action: 'Convert',
      steps: ['Choose one or more photos', 'Pick format and quality', 'Download the result'],
      faq: [
        { q: 'Are my photos uploaded?', a: 'No. They are converted on your device and never leave it.' },
        { q: 'Is there a file limit?', a: 'No. The limit is your device’s memory.' },
        { q: 'Is the GPS location kept in the photo?', a: 'No. The converted file is written from scratch: location, capture date and other metadata are not copied.' },
      ],
      keywords: ['photo', 'iphone', 'heic to jpg', 'png to jpg', 'format'],
    },
  },
}
export default meta
