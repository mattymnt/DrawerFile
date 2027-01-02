import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'pdf-merge-split',
  category: 'pdf',
  accept: ['.pdf'],
  multiple: true,
  top: 2,
  text: {
    it: {
      slug: 'unisci-dividi-pdf',
      title: 'Unisci e dividi PDF',
      seoTitle: 'Unire PDF e dividere PDF online gratis',
      description: 'Metti più PDF in uno solo, o dividine uno in più file',
      action: 'Unisci o dividi',
      steps: ['Scegli più PDF per unirli, o uno per dividerlo', 'Metti in ordine i file o indica gli intervalli', 'Scarica il risultato'],
      faq: [
        { q: 'Il file viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'Segnalibri e moduli restano?', a: 'Le pagine sì; segnalibri e campi compilabili possono andare persi.' },
        { q: 'E se il PDF è protetto?', a: 'Non si può modificare: serve prima una copia senza password.' },
      ],
      keywords: ['unire', 'dividere', 'separare', 'pagine', 'documento'],
    },
    en: {
      slug: 'merge-split-pdf',
      title: 'Merge and split PDF',
      seoTitle: 'Merge PDF and split PDF online free',
      description: 'Put several PDFs into one, or split one into several files',
      action: 'Merge or split',
      steps: ['Choose several PDFs to merge, or one to split', 'Order the files or type the ranges', 'Download the result'],
      faq: [
        { q: 'Is my file uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'Are bookmarks and forms kept?', a: 'The pages are; bookmarks and fillable fields may be lost.' },
        { q: 'What if the PDF is protected?', a: 'It can’t be edited: you need a copy without the password first.' },
      ],
      keywords: ['merge', 'split', 'join', 'pages', 'document'],
    },
  },
}
export default meta
