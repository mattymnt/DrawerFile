import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'pdf-edit',
  category: 'pdf',
  accept: ['.pdf'],
  multiple: false,
  top: 1,
  text: {
    it: {
      slug: 'modifica-pdf',
      title: 'Modifica PDF',
      seoTitle: 'Modificare un PDF: aggiungere testo e immagini',
      description: 'Aggiungi testo e immagini a un PDF',
      action: 'Salva il PDF',
      steps: ['Scegli un PDF', 'Aggiungi testo e immagini e spostali dove vuoi', 'Salva e scarica il nuovo PDF'],
      faq: [
        { q: 'Il file viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'Che carattere viene usato?', a: 'Arimo, Tinos o Cousine: hanno le stesse misure di Arial, Times New Roman e Courier New.' },
        { q: 'Il resto del documento cambia?', a: 'No. Le aggiunte vengono appoggiate sopra le pagine, che restano come sono.' },
        { q: 'Posso modificare un PDF che vieta le modifiche?', a: 'No. Se il documento è protetto, lo strumento lo dice appena lo apri.' },
      ],
      keywords: ['modifica', 'modificare', 'editor', 'scrivi', 'testo', 'immagine'],
    },
    en: {
      slug: 'edit-pdf',
      title: 'Edit PDF',
      seoTitle: 'Edit a PDF: add text and images',
      description: 'Add text and images to a PDF',
      action: 'Save the PDF',
      steps: ['Choose a PDF', 'Add text and images and move them where you want', 'Save and download the new PDF'],
      faq: [
        { q: 'Is my file uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'Which font is used?', a: 'Arimo, Tinos or Cousine: they have the same measures as Arial, Times New Roman and Courier New.' },
        { q: 'Does the rest of the document change?', a: 'No. Additions are laid over the pages, which stay as they are.' },
        { q: 'Can I edit a PDF that forbids changes?', a: 'No. If the document is protected, the tool says so as soon as you open it.' },
      ],
      keywords: ['edit', 'editor', 'write', 'add text', 'image'],
    },
  },
}
export default meta
