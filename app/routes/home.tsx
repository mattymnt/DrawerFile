import { useLocation } from 'react-router'
import type { MetaFunction } from 'react-router'
import { langFromPath, langs, t } from '../core/i18n'

export const meta: MetaFunction = ({ location }) => {
  const lang = langFromPath(location.pathname)
  return [
    { title: t(lang, 'tagline') },
    { name: 'description', content: t(lang, 'intro') },
    ...langs.map((l) => ({ tagName: 'link', rel: 'alternate', hrefLang: l, href: `/${l}/` })),
  ]
}

export default function Home() {
  const lang = langFromPath(useLocation().pathname)
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-3xl font-semibold">{t(lang, 'tagline')}</h1>
      <p className="mt-2">{t(lang, 'intro')}</p>
      <p className="mt-8">{t(lang, 'noTools')}</p>
    </main>
  )
}
