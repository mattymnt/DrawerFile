import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'image-crop',
  category: 'image',
  accept: ['.heic', '.heif', '.jpg', '.jpeg', '.png', '.webp', '.avif'],
  multiple: false,
  top: 5,
  text: {
    it: {
      slug: 'ritaglia-immagine',
      title: 'Ritaglia e ruota',
      seoTitle: 'Ritagliare e ruotare foto online gratis',
      description: 'Taglia i bordi di una foto e raddrizzala a scatti di 90 gradi',
      action: 'Ritaglia',
      steps: ['Scegli un’immagine', 'Ruota e sistema il riquadro', 'Scarica il risultato'],
      faq: [
        { q: 'Posso avere un formato preciso?', a: 'Sì: 1:1, 4:5, 16:9 e 9:16. Con “Libero” il riquadro prende la forma che vuoi.' },
        { q: 'Che formato ottengo?', a: 'Lo stesso di partenza. Le foto HEIC diventano JPG.' },
      ],
      keywords: ['foto', 'tagliare', 'girare', 'raddrizza', 'quadrata', 'instagram'],
    },
    en: {
      slug: 'crop-image',
      title: 'Crop and rotate',
      seoTitle: 'Crop and rotate photos online free',
      description: 'Trim the edges of a photo and turn it in 90-degree steps',
      action: 'Crop',
      steps: ['Choose an image', 'Rotate and adjust the box', 'Download the result'],
      faq: [
        { q: 'Can I get an exact shape?', a: 'Yes: 1:1, 4:5, 16:9 and 9:16. With “Free” the box takes any shape you want.' },
        { q: 'Which format do I get?', a: 'The same as the original. HEIC photos become JPG.' },
      ],
      keywords: ['photo', 'trim', 'cut', 'turn', 'square', 'instagram'],
    },
  },
}
export default meta
