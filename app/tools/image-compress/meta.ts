import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'image-compress',
  category: 'image',
  accept: ['.jpg', '.jpeg', '.png', '.webp', '.avif'],
  multiple: true,
  top: 2,
  text: {
    it: {
      slug: 'comprimi-immagine',
      title: 'Comprimi immagine',
      seoTitle: 'Comprimere immagini JPG e PNG online gratis',
      description: 'Riduci il peso di foto JPG, PNG, WebP e AVIF senza cambiarne le dimensioni',
      action: 'Comprimi',
      steps: ['Scegli una o più immagini', 'Decidi il livello di qualità', 'Confronta e scarica'],
      faq: [
        { q: 'Cambiano formato o dimensioni?', a: 'No. Cambia solo il peso del file.' },
        { q: 'I PNG perdono qualità?', a: 'No. I PNG vengono compressi senza perdita: il livello scelto vale per gli altri formati.' },
        { q: 'La posizione GPS resta nella foto?', a: 'In JPG, WebP e AVIF compressi no: posizione e altri metadati spariscono. Restano invece nei PNG e nei file già ottimizzati, dove ti ridiamo l’originale.' },
      ],
      keywords: ['foto', 'ridurre peso', 'ottimizza', 'kb', 'compressione'],
    },
    en: {
      slug: 'compress-image',
      title: 'Compress image',
      seoTitle: 'Compress JPG and PNG images online free',
      description: 'Make JPG, PNG, WebP and AVIF photos lighter without changing their size',
      action: 'Compress',
      steps: ['Choose one or more images', 'Pick a quality level', 'Compare and download'],
      faq: [
        { q: 'Do format or dimensions change?', a: 'No. Only the file weight changes.' },
        { q: 'Do PNGs lose quality?', a: 'No. PNGs are compressed without loss: the chosen level applies to the other formats.' },
        { q: 'Is the GPS location kept in the photo?', a: 'Not in compressed JPG, WebP and AVIF files: location and other metadata are removed. They are kept in PNGs and in already optimized files, where you get the original back.' },
      ],
      keywords: ['photo', 'reduce size', 'optimize', 'kb', 'compression'],
    },
  },
}
export default meta
