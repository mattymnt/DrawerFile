import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'video-trim',
  category: 'video',
  accept: ['.mp4', '.m4v', '.mov', '.webm', '.mkv'],
  multiple: false,
  top: 3,
  text: {
    it: {
      slug: 'taglia-video',
      title: 'Taglia video',
      seoTitle: 'Tagliare un video online gratis',
      description: 'Tieni solo il pezzo di video che ti serve, scegliendo inizio e fine',
      action: 'Taglia',
      steps: ['Scegli un video', 'Imposta inizio e fine', 'Scarica il risultato'],
      faq: [
        { q: 'Il video viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'Il taglio è preciso?', a: 'Sì: se serve il video viene ricodificato per partire dal punto esatto.' },
        { q: 'In che formato esce?', a: 'Nello stesso del video scelto; M4V diventa MP4.' },
      ],
      keywords: ['accorcia', 'ritaglia durata', 'clip', 'mp4'],
    },
    en: {
      slug: 'trim-video',
      title: 'Trim video',
      seoTitle: 'Trim and cut video online free',
      description: 'Keep only the part of the video you need, choosing start and end',
      action: 'Trim',
      steps: ['Choose a video', 'Set start and end', 'Download the result'],
      faq: [
        { q: 'Is my video uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'Is the cut precise?', a: 'Yes: when needed the video is re-encoded so it starts at the exact point.' },
        { q: 'Which format do I get?', a: 'The same as the chosen video; M4V becomes MP4.' },
      ],
      keywords: ['shorten', 'cut', 'clip', 'mp4'],
    },
  },
}
export default meta
