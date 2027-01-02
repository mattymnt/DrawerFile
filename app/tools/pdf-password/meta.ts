import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'pdf-password',
  category: 'pdf',
  accept: ['.pdf'],
  multiple: false,
  text: {
    it: {
      slug: 'password-pdf',
      title: 'Password PDF',
      seoTitle: 'Proteggere PDF con password o toglierla',
      description: 'Proteggi un PDF con una password, o toglila se la conosci',
      action: 'Applica',
      steps: ['Scegli il PDF', 'Scegli se aggiungere o togliere la password e scrivila', 'Scarica il nuovo PDF'],
      faq: [
        { q: 'Il file viene caricato online?', a: 'No. Il file e la password restano sul tuo dispositivo.' },
        { q: 'Ho dimenticato la password', a: 'Non si può recuperare: per toglierla devi conoscerla.' },
        { q: 'Quanto è sicura?', a: 'Il PDF viene cifrato con AES a 256 bit. La sicurezza dipende da quanto è lunga e difficile da indovinare la password.' },
      ],
      keywords: ['password', 'proteggere', 'cifrare', 'sbloccare', 'togliere'],
    },
    en: {
      slug: 'pdf-password',
      title: 'PDF password',
      seoTitle: 'Password protect a PDF or remove it',
      description: 'Protect a PDF with a password, or remove it if you know it',
      action: 'Apply',
      steps: ['Choose the PDF', 'Choose whether to add or remove the password, and type it', 'Download the new PDF'],
      faq: [
        { q: 'Is my file uploaded?', a: 'No. The file and the password stay on your device.' },
        { q: 'I forgot the password', a: 'It can’t be recovered: you need to know it to remove it.' },
        { q: 'How safe is it?', a: 'The PDF is encrypted with 256-bit AES. Safety depends on how long and hard to guess the password is.' },
      ],
      keywords: ['password', 'protect', 'encrypt', 'unlock', 'remove'],
    },
  },
}
export default meta
