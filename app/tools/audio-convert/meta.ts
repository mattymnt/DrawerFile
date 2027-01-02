import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'audio-convert',
  category: 'audio',
  accept: ['.mp3', '.wav', '.flac', '.ogg', '.oga', '.opus', '.m4a', '.aac'],
  multiple: true,
  text: {
    it: {
      slug: 'converti-audio',
      title: 'Converti audio',
      seoTitle: 'Convertire audio in MP3, WAV, OGG, FLAC online',
      description: 'Trasforma i file audio in MP3, WAV, FLAC o Ogg',
      action: 'Converti',
      steps: ['Scegli uno o più file audio', 'Decidi il formato', 'Scarica il risultato'],
      faq: [
        { q: 'Il file viene caricato online?', a: 'No. Viene elaborato sul tuo dispositivo e non esce mai.' },
        { q: 'Passando a FLAC o WAV la qualità migliora?', a: 'No: non si può recuperare quello che MP3 o AAC hanno già tolto.' },
        { q: 'Che cosa c’è nei file Ogg?', a: 'Audio Opus, che pesa poco e suona bene.' },
      ],
      keywords: ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'musica', 'formato'],
    },
    en: {
      slug: 'convert-audio',
      title: 'Convert audio',
      seoTitle: 'Convert audio to MP3, WAV, OGG or FLAC online',
      description: 'Turn audio files into MP3, WAV, FLAC or Ogg',
      action: 'Convert',
      steps: ['Choose one or more audio files', 'Pick the format', 'Download the result'],
      faq: [
        { q: 'Is my file uploaded?', a: 'No. It is processed on your device and never leaves it.' },
        { q: 'Does FLAC or WAV improve quality?', a: 'No: what MP3 or AAC already removed can’t be brought back.' },
        { q: 'What is inside the Ogg files?', a: 'Opus audio, which is small and sounds good.' },
      ],
      keywords: ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'music', 'format'],
    },
  },
}
export default meta
