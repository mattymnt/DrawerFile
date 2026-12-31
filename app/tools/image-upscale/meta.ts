import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'image-upscale',
  category: 'image',
  accept: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif'],
  multiple: true,
  text: {
    it: {
      slug: 'ingrandisci-immagine',
      title: 'Ingrandisci immagine',
      description: 'Raddoppia o quadruplica una foto piccola, più nitida e con meno disturbo',
      action: 'Ingrandisci',
      steps: ['Scegli una o più immagini', 'Scegli 2x o 4x', 'Scarica il risultato'],
      faq: [
        { q: 'Le mie foto vengono caricate online?', a: 'No. Il modello che ingrandisce gira sul tuo dispositivo.' },
        { q: 'Perché la prima volta scarica qualcosa?', a: 'Servono il motore e il modello, circa 20 MB, o 34 MB se il browser può usare la scheda video. Restano salvati nel browser.' },
        { q: 'Quanto ci mette?', a: 'Con la scheda video pochi secondi. Con il solo processore circa un minuto e mezzo per ogni megapixel della foto di partenza.' },
        { q: 'Il risultato può sembrare dipinto?', a: 'Sì, succede con rocce, erba, capelli e altri dettagli fini: il modello ricostruisce ciò che nella foto non c’è. Rende meglio con foto piccole o molto compresse.' },
        { q: 'C’è un limite di dimensione?', a: 'Il risultato non può superare i 100 megapixel: per il 4x la foto di partenza deve stare entro circa 6 megapixel.' },
      ],
      keywords: ['upscaling', 'risoluzione', 'nitida', '2x', '4x', 'foto', 'ai'],
    },
    en: {
      slug: 'upscale-image',
      title: 'Upscale image',
      description: 'Make a small photo two or four times larger, sharper and with less noise',
      action: 'Upscale',
      steps: ['Choose one or more images', 'Pick 2x or 4x', 'Download the result'],
      faq: [
        { q: 'Are my photos uploaded?', a: 'No. The model that enlarges them runs on your device.' },
        { q: 'Why does it download something the first time?', a: 'It needs the engine and the model, about 20 MB, or 34 MB if your browser can use the graphics card. They stay saved in your browser.' },
        { q: 'How long does it take?', a: 'A few seconds with the graphics card. With the processor alone, about a minute and a half for each megapixel of the original photo.' },
        { q: 'Can the result look painted?', a: 'Yes, with rocks, grass, hair and other fine details: the model rebuilds what is not in the photo. It works best on small or heavily compressed photos.' },
        { q: 'Is there a size limit?', a: 'The result cannot exceed 100 megapixels: for 4x the original photo must be within about 6 megapixels.' },
      ],
      keywords: ['upscaling', 'resolution', 'sharper', '2x', '4x', 'photo', 'ai'],
    },
  },
}
export default meta
