import type { ToolMeta } from '../../core/types'

const meta: ToolMeta = {
  id: 'image-to-pdf',
  category: 'pdf',
  accept: ['.heic', '.heif', '.jpg', '.jpeg', '.png', '.webp', '.avif'],
  multiple: true,
  top: 5,
  text: {
    it: {
      slug: 'jpg-in-pdf',
      title: 'JPG in PDF',
      seoTitle: 'Da JPG a PDF: unire foto in un PDF gratis',
      description: 'Unisci foto e immagini in un solo PDF, nell’ordine che vuoi',
      action: 'Crea PDF',
      steps: ['Scegli una o più immagini', 'Mettile in ordine e scegli la pagina', 'Scarica il PDF'],
      faq: [
        { q: 'Posso usare anche PNG o foto HEIC?', a: 'Sì. Vanno bene JPG, PNG, WebP, AVIF e HEIC, anche mescolati.' },
        { q: 'La posizione GPS finisce nel PDF?', a: 'No. Posizione e altri metadati delle foto non passano nel PDF.' },
      ],
      keywords: ['foto', 'immagini', 'documento', 'unire', 'png', 'scansione'],
    },
    en: {
      slug: 'jpg-to-pdf',
      title: 'JPG to PDF',
      seoTitle: 'JPG to PDF: combine images into one PDF free',
      description: 'Put photos and images into a single PDF, in the order you want',
      action: 'Create PDF',
      steps: ['Choose one or more images', 'Order them and pick the page', 'Download the PDF'],
      faq: [
        { q: 'Can I use PNG or HEIC photos too?', a: 'Yes. JPG, PNG, WebP, AVIF and HEIC all work, even mixed.' },
        { q: 'Does the GPS location end up in the PDF?', a: 'No. Location and other photo metadata are not copied into the PDF.' },
      ],
      keywords: ['photo', 'images', 'document', 'merge', 'png', 'scan'],
    },
  },
}
export default meta
