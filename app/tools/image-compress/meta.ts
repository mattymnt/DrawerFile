import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'image-compress',
  category: 'image',
  accept: ['.jpg', '.jpeg', '.png', '.webp', '.avif'],
  multiple: true,
  text: {
    it: {
      slug: 'comprimi-immagine',
      title: 'Comprimi immagine',
      description: 'Riduci il peso di foto JPG, PNG, WebP e AVIF senza cambiarne le dimensioni',
      action: 'Comprimi',
      steps: ['Scegli una o più immagini', 'Decidi il livello di qualità', 'Confronta e scarica'],
      faq: [
        { q: 'Cambiano formato o dimensioni?', a: 'No. Cambia solo il peso del file.' },
        { q: 'I PNG perdono qualità?', a: 'No. I PNG vengono compressi senza perdita: il livello scelto vale per gli altri formati.' },
      ],
      keywords: ['foto', 'ridurre peso', 'ottimizza', 'kb', 'compressione'],
    },
    en: {
      slug: 'compress-image',
      title: 'Compress image',
      description: 'Make JPG, PNG, WebP and AVIF photos lighter without changing their size',
      action: 'Compress',
      steps: ['Choose one or more images', 'Pick a quality level', 'Compare and download'],
      faq: [
        { q: 'Do format or dimensions change?', a: 'No. Only the file weight changes.' },
        { q: 'Do PNGs lose quality?', a: 'No. PNGs are compressed without loss: the chosen level applies to the other formats.' },
      ],
      keywords: ['photo', 'reduce size', 'optimize', 'kb', 'compression'],
    },
  },
}
export default meta
