import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'audio-extract',
  category: 'audio',
  accept: ['.mp4', '.m4v', '.mov', '.webm', '.mkv'],
  multiple: false,
  text: {
    it: {
      slug: 'estrai-audio',
      title: 'Estrai audio',
      seoTitle: 'Estrarre audio da un video (MP4 in MP3) online',
      description: 'Salva la traccia audio di un video in MP3, WAV o com’è',
      action: 'Estrai',
      steps: ['Scegli un video', 'Decidi il formato', 'Scarica l’audio'],
      faq: [
        { q: 'Il file viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'Cosa vuol dire Originale?', a: 'La traccia viene copiata senza ricodificarla, quindi non perde qualità. Di solito esce un file M4A o Ogg.' },
        { q: 'Che qualità ha l’MP3?', a: '192 kbps.' },
      ],
      keywords: ['mp3 da video', 'musica', 'colonna sonora', 'mp4 in mp3'],
    },
    en: {
      slug: 'extract-audio',
      title: 'Extract audio',
      seoTitle: 'Extract audio from video (MP4 to MP3) online',
      description: 'Save the sound of a video as MP3, WAV or as it is',
      action: 'Extract',
      steps: ['Choose a video', 'Pick the format', 'Download the audio'],
      faq: [
        { q: 'Is my file uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'What does Original mean?', a: 'The track is copied without re-encoding, so it loses no quality. You usually get an M4A or Ogg file.' },
        { q: 'What quality is the MP3?', a: '192 kbps.' },
      ],
      keywords: ['mp3 from video', 'music', 'soundtrack', 'mp4 to mp3'],
    },
  },
}
export default meta
