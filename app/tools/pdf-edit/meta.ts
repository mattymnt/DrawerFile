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
      seoTitle: 'Modificare e compilare un PDF, e firmarlo',
      description: 'Scrivi su un PDF, firmalo e compila i moduli',
      action: 'Salva il PDF',
      steps: ['Scegli un PDF', 'Compila i campi o aggiungi testo, firma, immagini e disegni', 'Salva e scarica il nuovo PDF'],
      faq: [
        { q: 'Il file viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'La firma ha valore di firma digitale?', a: 'No. È un disegno sulla pagina, non una firma digitale certificata, e non viene salvata dopo la chiusura.' },
        { q: 'Che carattere viene usato?', a: 'Arimo, Tinos o Cousine: hanno le stesse misure di Arial, Times New Roman e Courier New.' },
        { q: 'Il resto del documento cambia?', a: 'No. Le aggiunte vengono appoggiate sopra le pagine, che restano come sono.' },
        { q: 'Posso modificare un PDF che vieta le modifiche?', a: 'No. Se il documento è protetto, lo strumento lo dice appena lo apri.' },
      ],
      keywords: ['modifica', 'modificare', 'editor', 'scrivi', 'testo', 'immagine', 'firma', 'firmare', 'evidenzia', 'compila', 'modulo'],
    },
    en: {
      slug: 'edit-pdf',
      title: 'Edit PDF',
      seoTitle: 'Edit, fill in and sign a PDF',
      description: 'Write on a PDF, sign it and fill in forms',
      action: 'Save the PDF',
      steps: ['Choose a PDF', 'Fill in the fields or add text, a signature, images and drawings', 'Save and download the new PDF'],
      faq: [
        { q: 'Is my file uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'Is the signature a digital signature?', a: 'No. It is a drawing on the page, not a certified digital signature, and it is not saved after you close.' },
        { q: 'Which font is used?', a: 'Arimo, Tinos or Cousine: they have the same measures as Arial, Times New Roman and Courier New.' },
        { q: 'Does the rest of the document change?', a: 'No. Additions are laid over the pages, which stay as they are.' },
        { q: 'Can I edit a PDF that forbids changes?', a: 'No. If the document is protected, the tool says so as soon as you open it.' },
      ],
      keywords: ['edit', 'editor', 'write', 'add text', 'image', 'sign', 'signature', 'highlight', 'fill', 'form'],
    },
  },
}
export default meta
