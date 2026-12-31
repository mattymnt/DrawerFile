import { Link } from 'react-router'
import { licensesPath, privacyPath, t } from '../core/i18n'
import type { Lang } from '../core/types'
import { ThemeToggle } from './ThemeToggle'

export function Page({ lang, otherPath, children }: { lang: Lang; otherPath: string; children: React.ReactNode }) {
  const other = lang === 'it' ? 'en' : 'it'
  return (
    <>
      <a href="#main" className="btn btn-solid sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2">{t(lang, 'skip')}</a>
      <header className="wrap flex flex-wrap items-center gap-2 py-4">
        <Link to={`/${lang}/`} className="display mr-auto flex min-h-11 items-center gap-2 text-2xl font-black">
          <span aria-hidden className="grid grid-cols-2 gap-0.5">
            {['image', 'video', 'audio', 'pdf'].map((c) => <span key={c} className="size-2.5 rounded-[3px]" style={{ background: `var(--${c})` }} />)}
          </span>
          DrawerFile
        </Link>
        <Link to={otherPath} className="btn" hrefLang={other} lang={other}>{other === 'it' ? 'Italiano' : 'English'}</Link>
        <ThemeToggle lang={lang} />
      </header>
      <main id="main" className="wrap pb-20">{children}</main>
      <footer className="wrap flex flex-wrap gap-x-6 border-t border-(--hair) py-4">
        <Link to={privacyPath(lang)} className="flex min-h-11 items-center underline">{t(lang, 'privacy')}</Link>
        <Link to={licensesPath(lang)} className="flex min-h-11 items-center underline">{t(lang, 'licenses')}</Link>
        <a href="https://github.com/mattymnt/DrawerFile" className="flex min-h-11 items-center underline">GitHub</a>
      </footer>
    </>
  )
}
