import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'video-compress',
  category: 'video',
  accept: ['.mp4', '.m4v', '.mov', '.webm', '.mkv'],
  multiple: false,
  top: 2,
  text: {
    it: {
      slug: 'comprimi-video',
      title: 'Comprimi video',
      seoTitle: 'Comprimere video MP4 online gratis',
      description: 'Riduci il peso di un video, scegliendo la qualità o la dimensione massima',
      action: 'Comprimi',
      steps: ['Scegli un video', 'Decidi qualità o dimensione', 'Scarica il risultato'],
      faq: [
        { q: 'Il video viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'In che formato esce?', a: 'Sempre in MP4.' },
        { q: 'Quanto ci vuole?', a: 'Dipende dal video e dal dispositivo: puoi annullare quando vuoi.' },
      ],
      keywords: ['ridurre peso', 'mb', 'whatsapp', 'email', 'mp4'],
    },
    en: {
      slug: 'compress-video',
      title: 'Compress video',
      seoTitle: 'Compress MP4 video online free',
      description: 'Make a video lighter, choosing the quality or the maximum size',
      action: 'Compress',
      steps: ['Choose a video', 'Pick quality or size', 'Download the result'],
      faq: [
        { q: 'Is my video uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'Which format do I get?', a: 'Always MP4.' },
        { q: 'How long does it take?', a: 'It depends on the video and the device: you can cancel at any time.' },
      ],
      keywords: ['reduce size', 'mb', 'whatsapp', 'email', 'mp4'],
    },
  },
}
export default meta
