import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'video-convert',
  category: 'video',
  accept: ['.mp4', '.m4v', '.mov', '.webm', '.mkv'],
  multiple: false,
  top: 1,
  text: {
    it: {
      slug: 'converti-video',
      title: 'Converti video',
      seoTitle: 'Convertire video in MP4 o WebM online',
      description: 'Trasforma video MOV, MKV, WebM e MP4 in MP4, WebM, MOV o MKV',
      action: 'Converti',
      steps: ['Scegli un video', 'Decidi il formato', 'Scarica il risultato'],
      faq: [
        { q: 'Il video viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'Perde qualità?', a: 'Se il nuovo formato accetta gli stessi codec, le tracce vengono copiate così come sono. Altrimenti il video viene ricodificato.' },
        { q: 'Posso convertire i file AVI?', a: 'No: il browser non li legge. Lo stesso vale per WMV e FLV.' },
      ],
      keywords: ['mov in mp4', 'mkv in mp4', 'webm', 'formato', 'filmato'],
    },
    en: {
      slug: 'convert-video',
      title: 'Convert video',
      seoTitle: 'Convert video to MP4 or WebM online',
      description: 'Turn MOV, MKV, WebM and MP4 videos into MP4, WebM, MOV or MKV',
      action: 'Convert',
      steps: ['Choose a video', 'Pick the format', 'Download the result'],
      faq: [
        { q: 'Is my video uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'Does it lose quality?', a: 'If the new format accepts the same codecs, the tracks are copied as they are. Otherwise the video is re-encoded.' },
        { q: 'Can I convert AVI files?', a: 'No: the browser can’t read them. The same goes for WMV and FLV.' },
      ],
      keywords: ['mov to mp4', 'mkv to mp4', 'webm', 'format', 'movie'],
    },
  },
}
export default meta
