import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'pdf-pages',
  category: 'pdf',
  accept: ['.pdf'],
  multiple: false,
  top: 6,
  text: {
    it: {
      slug: 'ordina-ruota-pagine-pdf',
      title: 'Organizza pagine PDF',
      seoTitle: 'Ruotare, ordinare ed eliminare pagine PDF',
      description: 'Ruota, sposta ed elimina le pagine di un PDF',
      action: 'Crea il PDF',
      steps: ['Scegli un PDF', 'Ruota, sposta o elimina le pagine', 'Scarica il nuovo PDF'],
      faq: [
        { q: 'Il file viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'La qualità cambia?', a: 'No. Le pagine non vengono ricreate: cambiano solo ordine e orientamento.' },
        { q: 'Posso togliere pagine con dati riservati?', a: 'La pagina sparisce, ma i valori dei moduli e le descrizioni nascoste possono restare nel file. Per dati riservati controlla il risultato o parti da una copia senza quei dati.' },
        { q: 'Posso unire più PDF?', a: 'Sì, con lo strumento «Unisci e dividi PDF».' },
      ],
      keywords: ['ruota', 'ruotare', 'elimina', 'eliminare', 'riordina', 'sposta', 'pagine'],
    },
    en: {
      slug: 'organize-pdf-pages',
      title: 'Organize PDF pages',
      seoTitle: 'Rotate, reorder and delete PDF pages',
      description: 'Rotate, move and delete the pages of a PDF',
      action: 'Create the PDF',
      steps: ['Choose a PDF', 'Rotate, move or delete the pages', 'Download the new PDF'],
      faq: [
        { q: 'Is my file uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'Does quality change?', a: 'No. Pages are not recreated: only their order and orientation change.' },
        { q: 'Can I remove pages with private data?', a: 'The page goes, but form values and hidden descriptions may stay in the file. For private data, check the result or start from a copy without it.' },
        { q: 'Can I merge several PDFs?', a: 'Yes, with the “Merge and split PDF” tool.' },
      ],
      keywords: ['rotate', 'delete', 'remove', 'reorder', 'move', 'pages'],
    },
  },
}
export default meta
