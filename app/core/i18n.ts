import type { Lang } from './types'

const it = {
  tagline: 'Strumenti gratuiti per i tuoi file',
  intro: 'Immagini, video, audio e PDF. I file restano sul tuo dispositivo.',
  drop: 'Butta dentro un file',
  free: 'Gratis, senza registrazione. I file restano sul tuo dispositivo.',
  search: 'Cerca: heic, mp3, pdf',
  categories: 'Categorie',
  all: 'Tutti',
  image: 'Immagini',
  video: 'Video',
  audio: 'Audio',
  pdf: 'PDF',
  results: 'Strumenti trovati:',
  noResults: 'Nessuno strumento trovato',
  showAll: 'Mostra tutti',
  dropHere: 'Trascina qui un file, ti mostro cosa puoi farci',
  forFiles: 'Ecco cosa puoi fare con',
  chooseFile: 'Scegli un file',
  chooseFiles: 'Scegli i file',
  orDrag: 'oppure trascinali qui',
  accepted: 'Formati accettati:',
  alreadyOptimized: 'Già ottimizzata: resta l’originale',
  compare: 'Confronto: prima a sinistra, dopo a destra',
  before: 'Prima',
  after: 'Dopo',
  working: 'Sto lavorando…',
  cancel: 'Annulla',
  again: 'Cambia opzioni',
  done: 'Fatto',
  download: 'Scarica',
  downloadAll: 'Scarica tutti (ZIP)',
  other: 'Altri file',
  remove: 'Togli tutto',
  howTo: 'Come si fa',
  questions: 'Domande',
  skip: 'Vai al contenuto',
  theme: 'Tema',
  themeSystem: 'come il sistema',
  themeLight: 'chiaro',
  themeDark: 'scuro',
  notFound: 'Questa pagina non esiste',
  backHome: 'Torna agli strumenti',
  privacy: 'Privacy',
  licenses: 'Licenze',
  updateReady: 'È pronta una nuova versione',
  update: 'Aggiorna',
  errUnreadable: 'Non riesco a leggere questo file. Controlla che si apra sul tuo dispositivo e che sia del formato giusto.',
  errTooLarge: 'L’immagine è troppo grande (oltre 100 megapixel). Usane una più piccola.',
  errNoSpace: 'Non c’è abbastanza spazio libero sul dispositivo.',
  errUnsupported: 'Questo formato non è supportato dal tuo browser.',
  errUnknown: 'Qualcosa è andato storto. Riprova: i tuoi file sono ancora qui.',
}
export type MessageKey = keyof typeof it
const en: Record<MessageKey, string> = {
  tagline: 'Free tools for your files',
  intro: 'Images, video, audio and PDF. Your files stay on your device.',
  drop: 'Drop a file in',
  free: 'Free, no sign-up. Your files stay on your device.',
  search: 'Search: heic, mp3, pdf',
  categories: 'Categories',
  all: 'All',
  image: 'Images',
  video: 'Video',
  audio: 'Audio',
  pdf: 'PDF',
  results: 'Tools found:',
  noResults: 'No tools found',
  showAll: 'Show all',
  dropHere: 'Drag a file here to see what you can do with it',
  forFiles: 'Here is what you can do with',
  chooseFile: 'Choose a file',
  chooseFiles: 'Choose files',
  orDrag: 'or drag them here',
  accepted: 'Accepted formats:',
  alreadyOptimized: 'Already optimized: the original is kept',
  compare: 'Comparison: before on the left, after on the right',
  before: 'Before',
  after: 'After',
  working: 'Working…',
  cancel: 'Cancel',
  again: 'Change options',
  done: 'Done',
  download: 'Download',
  downloadAll: 'Download all (ZIP)',
  other: 'More files',
  remove: 'Remove all',
  howTo: 'How it works',
  questions: 'Questions',
  skip: 'Skip to content',
  theme: 'Theme',
  themeSystem: 'system',
  themeLight: 'light',
  themeDark: 'dark',
  notFound: 'This page does not exist',
  backHome: 'Back to the tools',
  privacy: 'Privacy',
  licenses: 'Licenses',
  updateReady: 'A new version is ready',
  update: 'Update',
  errUnreadable: 'This file can’t be read. Check that it opens on your device and has the right format.',
  errTooLarge: 'The image is too large (over 100 megapixels). Use a smaller one.',
  errNoSpace: 'There isn’t enough free space on your device.',
  errUnsupported: 'Your browser doesn’t support this format.',
  errUnknown: 'Something went wrong. Try again: your files are still here.',
}
export const messages = { it, en }
export const langs: Lang[] = ['it', 'en']

export const privacyPath = (lang: Lang) => `/${lang}/privacy/`
export const licensesPath = (lang: Lang) => (lang === 'it' ? '/it/licenze/' : '/en/licenses/')

export const t = (lang: Lang, key: MessageKey): string => messages[lang][key]

export function pickLang(preferred: readonly string[]): Lang {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0]
    if (base === 'it' || base === 'en') return base
  }
  return 'en'
}

export const langFromPath = (pathname: string): Lang => (/^\/it(\/|$)/.test(pathname) ? 'it' : 'en')
