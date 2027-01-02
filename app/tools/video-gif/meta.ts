import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'video-gif',
  category: 'video',
  accept: ['.mp4', '.m4v', '.mov', '.webm', '.mkv'],
  multiple: false,
  top: 5,
  text: {
    it: {
      slug: 'video-in-gif',
      title: 'Video in GIF',
      seoTitle: 'Da video a GIF online gratis',
      description: 'Trasforma un pezzo di video in una GIF animata',
      action: 'Crea GIF',
      steps: ['Scegli un video', 'Imposta inizio, fine e misura', 'Scarica la GIF'],
      faq: [
        { q: 'Il file viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'Quanto può durare la GIF?', a: 'Si parte dai primi 15 secondi; puoi allungare il pezzo, ma il file diventa presto molto pesante.' },
        { q: 'La GIF ha l’audio?', a: 'No: il formato GIF non lo prevede.' },
      ],
      keywords: ['animazione', 'meme', 'mp4 in gif', 'filmato'],
    },
    en: {
      slug: 'video-to-gif',
      title: 'Video to GIF',
      seoTitle: 'Video to GIF converter, free and online',
      description: 'Turn part of a video into an animated GIF',
      action: 'Create GIF',
      steps: ['Choose a video', 'Set start, end and size', 'Download the GIF'],
      faq: [
        { q: 'Is my file uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'How long can the GIF be?', a: 'It starts with the first 15 seconds; you can make the clip longer, but the file gets large quickly.' },
        { q: 'Does a GIF have sound?', a: 'No: the GIF format has none.' },
      ],
      keywords: ['animation', 'meme', 'mp4 to gif', 'movie'],
    },
  },
}
export default meta
