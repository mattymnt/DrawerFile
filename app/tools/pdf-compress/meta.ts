import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'pdf-compress',
  category: 'pdf',
  accept: ['.pdf'],
  multiple: true,
  top: 3,
  text: {
    it: {
      slug: 'comprimi-pdf',
      title: 'Comprimi PDF',
      seoTitle: 'Comprimere PDF online gratis',
      description: 'Rendi più leggero un PDF riducendo le sue immagini',
      action: 'Comprimi',
      steps: ['Scegli uno o più PDF', 'Scegli quanto comprimere', 'Scarica il PDF più leggero'],
      faq: [
        { q: 'Il file viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'Il testo resta selezionabile?', a: 'Sì. Si riducono solo le immagini; testo e disegni restano come sono.' },
        { q: 'Perché il file non è diventato più piccolo?', a: 'Se il PDF contiene soprattutto testo, o immagini già piccole, non c’è quasi niente da ridurre e resta l’originale. Restano come sono anche le immagini trasparenti e quelle a colori per la stampa (CMYK). Un PDF che vieta le modifiche resta com’è.' },
      ],
      keywords: ['comprimere', 'ridurre', 'peso', 'leggero', 'dimensione'],
    },
    en: {
      slug: 'compress-pdf',
      title: 'Compress PDF',
      seoTitle: 'Compress PDF online free',
      description: 'Make a PDF lighter by shrinking its images',
      action: 'Compress',
      steps: ['Choose one or more PDFs', 'Choose how much to compress', 'Download the lighter PDF'],
      faq: [
        { q: 'Is my file uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'Can I still select the text?', a: 'Yes. Only images are shrunk; text and drawings stay as they are.' },
        { q: 'Why isn’t the file smaller?', a: 'If the PDF is mostly text, or its images are already small, there is almost nothing to shrink and the original is kept. Transparent images and print colors (CMYK) also stay as they are. A PDF that forbids changes is left as it is.' },
      ],
      keywords: ['compress', 'reduce', 'size', 'smaller', 'shrink'],
    },
  },
}
export default meta
