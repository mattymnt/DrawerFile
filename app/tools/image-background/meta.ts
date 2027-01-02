import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'image-background',
  category: 'image',
  accept: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif'],
  multiple: true,
  top: 4,
  text: {
    it: {
      slug: 'rimuovi-sfondo',
      title: 'Rimuovi sfondo',
      seoTitle: 'Rimuovere lo sfondo da una foto gratis',
      description: 'Togli lo sfondo da una foto e scarica un PNG trasparente o con un colore a scelta',
      action: 'Rimuovi sfondo',
      steps: ['Scegli una o più foto', 'Decidi se trasparente o colorato', 'Scarica il PNG'],
      faq: [
        { q: 'Le mie foto vengono caricate online?', a: 'No. Il modello che riconosce il soggetto gira sul tuo dispositivo.' },
        { q: 'Perché la prima volta scarica qualcosa?', a: 'Servono il motore e il modello, circa 19 MB. Restano salvati nel browser.' },
        { q: 'Il ritaglio non è preciso, perché?', a: 'Il modello è piccolo per girare ovunque: funziona meglio con un soggetto ben staccato dallo sfondo. Capelli e dettagli sottili possono perdersi.' },
      ],
      keywords: ['scontornare', 'png trasparente', 'sfondo bianco', 'foto', 'ai'],
    },
    en: {
      slug: 'remove-background',
      title: 'Remove background',
      seoTitle: 'Remove background from image for free',
      description: 'Cut the background out of a photo and download a PNG, transparent or with a color of your choice',
      action: 'Remove background',
      steps: ['Choose one or more photos', 'Pick transparent or a color', 'Download the PNG'],
      faq: [
        { q: 'Are my photos uploaded?', a: 'No. The model that finds the subject runs on your device.' },
        { q: 'Why does it download something the first time?', a: 'It needs the engine and the model, about 19 MB. They stay saved in your browser.' },
        { q: 'Why is the cut-out not precise?', a: 'The model is small so it can run anywhere: it works best when the subject stands out from the background. Hair and fine details may be lost.' },
      ],
      keywords: ['cutout', 'transparent png', 'white background', 'photo', 'ai'],
    },
  },
}
export default meta
