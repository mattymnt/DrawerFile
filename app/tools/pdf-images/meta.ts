import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'pdf-images',
  category: 'pdf',
  accept: ['.pdf'],
  multiple: false,
  text: {
    it: {
      slug: 'estrai-immagini-pdf',
      title: 'Estrai immagini dal PDF',
      seoTitle: 'Estrarre immagini da un PDF online',
      description: 'Salva le foto e le figure contenute in un PDF',
      action: 'Estrai le immagini',
      steps: ['Scegli un PDF', 'Avvia l’estrazione', 'Scarica le immagini, anche in un solo ZIP'],
      faq: [
        { q: 'Il file viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'La qualità cambia?', a: 'Le foto salvate in JPG escono identiche. Le altre diventano PNG, senza perdite.' },
        { q: 'Perché manca un disegno?', a: 'Grafici e disegni fatti di linee non sono immagini: per averli usa «PDF in JPG». Vengono saltate anche le immagini sotto i 16 pixel.' },
      ],
      keywords: ['estrarre', 'immagini', 'foto', 'figure', 'salvare'],
    },
    en: {
      slug: 'extract-images-from-pdf',
      title: 'Extract images from PDF',
      seoTitle: 'Extract images from a PDF online',
      description: 'Save the photos and pictures inside a PDF',
      action: 'Extract images',
      steps: ['Choose a PDF', 'Start the extraction', 'Download the images, also as one ZIP'],
      faq: [
        { q: 'Is my file uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'Does quality change?', a: 'Photos stored as JPG come out identical. The others become PNG, lossless.' },
        { q: 'Why is a drawing missing?', a: 'Charts and drawings made of lines are not images: use “PDF to JPG” to get them. Images under 16 pixels are skipped too.' },
      ],
      keywords: ['extract', 'images', 'photos', 'pictures', 'save'],
    },
  },
}
export default meta
