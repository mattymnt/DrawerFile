import { SunMoon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { t } from '../core/i18n'
import type { Lang } from '../core/types'

const order = ['system', 'light', 'dark'] as const
const names = { system: 'themeSystem', light: 'themeLight', dark: 'themeDark' } as const

/** Eseguito nell'head prima del primo disegno, per evitare il lampo del tema sbagliato. */
export const themeScript = "try{var t=localStorage.theme;if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}"

export function ThemeToggle({ lang }: { lang: Lang }) {
  const [theme, setTheme] = useState<(typeof order)[number]>('system')
  useEffect(() => setTheme((document.documentElement.dataset.theme as 'light' | 'dark') ?? 'system'), [])
  const next = () => {
    const value = order[(order.indexOf(theme) + 1) % order.length]
    setTheme(value)
    if (value === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = value
    try { localStorage.theme = value } catch { /* memoria bloccata: vale solo per ora */ }
  }
  return (
    <button type="button" className="btn" onClick={next}>
      <SunMoon size={18} aria-hidden />
      <span className="max-sm:sr-only">{t(lang, 'theme')}: {t(lang, names[theme])}</span>
    </button>
  )
}
