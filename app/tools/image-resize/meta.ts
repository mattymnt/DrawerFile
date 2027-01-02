import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'image-resize',
  category: 'image',
  accept: ['.heic', '.heif', '.jpg', '.jpeg', '.png', '.webp', '.avif'],
  multiple: true,
  top: 3,
  text: {
    it: {
      slug: 'ridimensiona-immagine',
      title: 'Ridimensiona immagine',
      seoTitle: 'Ridimensionare immagini e foto online gratis',
      description: 'Cambia le misure di una foto in pixel, in percentuale o con un formato pronto',
      action: 'Ridimensiona',
      steps: ['Scegli una o più immagini', 'Indica le misure o il formato', 'Scarica il risultato'],
      faq: [
        { q: 'La foto si deforma?', a: 'No. Le proporzioni restano; i formati pronti ritagliano i bordi, tenendo il centro.' },
        { q: 'Che formato ottengo?', a: 'Lo stesso di partenza. Le foto HEIC diventano JPG.' },
      ],
      keywords: ['foto', 'pixel', 'misure', 'ritaglia', 'quadrata', 'instagram'],
    },
    en: {
      slug: 'resize-image',
      title: 'Resize image',
      seoTitle: 'Resize images and photos online free',
      description: 'Change a photo’s size in pixels, by percentage or with a preset shape',
      action: 'Resize',
      steps: ['Choose one or more images', 'Set the size or the shape', 'Download the result'],
      faq: [
        { q: 'Will the photo be stretched?', a: 'No. Proportions are kept; preset shapes crop the edges and keep the centre.' },
        { q: 'Which format do I get?', a: 'The same as the original. HEIC photos become JPG.' },
      ],
      keywords: ['photo', 'pixels', 'dimensions', 'crop', 'square', 'instagram'],
    },
  },
}
export default meta
