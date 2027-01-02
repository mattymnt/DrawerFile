import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'pdf-to-image',
  category: 'pdf',
  accept: ['.pdf'],
  multiple: false,
  top: 4,
  text: {
    it: {
      slug: 'pdf-in-jpg',
      title: 'PDF in JPG',
      seoTitle: 'Convertire PDF in JPG online gratis',
      description: 'Trasforma le pagine di un PDF in immagini JPG',
      action: 'Crea immagini',
      steps: ['Scegli un PDF', 'Indica le pagine, o lasciale tutte', 'Scarica le immagini, anche in un solo ZIP'],
      faq: [
        { q: 'Che risoluzione hanno le immagini?', a: '150 punti per pollice: un foglio A4 diventa circa 1240 × 1754 pixel.' },
        { q: 'E se il PDF ha una password?', a: 'Non si può convertire: serve prima una copia senza password.' },
      ],
      keywords: ['immagine', 'pagine', 'estrarre', 'foto', 'documento'],
    },
    en: {
      slug: 'pdf-to-jpg',
      title: 'PDF to JPG',
      seoTitle: 'PDF to JPG converter, free and online',
      description: 'Turn the pages of a PDF into JPG images',
      action: 'Create images',
      steps: ['Choose a PDF', 'Pick the pages, or keep them all', 'Download the images, or a single ZIP'],
      faq: [
        { q: 'What resolution are the images?', a: '150 dots per inch: an A4 page becomes about 1240 × 1754 pixels.' },
        { q: 'What if the PDF has a password?', a: 'It can’t be converted: you need a copy without the password first.' },
      ],
      keywords: ['image', 'pages', 'extract', 'picture', 'document'],
    },
  },
}
export default meta
