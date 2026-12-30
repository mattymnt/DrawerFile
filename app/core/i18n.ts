import type { Lang } from './types'

const it = {
  tagline: 'Strumenti gratuiti per i tuoi file',
  intro: 'Immagini, video, audio e PDF. I file restano sul tuo dispositivo.',
  noTools: 'Gli strumenti stanno arrivando.',
}
export type MessageKey = keyof typeof it
const en: Record<MessageKey, string> = {
  tagline: 'Free tools for your files',
  intro: 'Images, video, audio and PDF. Your files stay on your device.',
  noTools: 'Tools are on their way.',
}
export const messages = { it, en }
export const langs: Lang[] = ['it', 'en']

export const t = (lang: Lang, key: MessageKey): string => messages[lang][key]

export function pickLang(preferred: readonly string[]): Lang {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0]
    if (base === 'it' || base === 'en') return base
  }
  return 'en'
}

export const langFromPath = (pathname: string): Lang => (/^\/it(\/|$)/.test(pathname) ? 'it' : 'en')
