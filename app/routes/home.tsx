import { AudioLines, FileText, Image, Search, Video } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, type MetaFunction } from 'react-router'
import { DropZone } from '../components/DropZone'
import { Page } from '../components/Layout'
import { langFromPath, langs, t } from '../core/i18n'
import { searchTools, tools, toolsForFiles } from '../core/registry'
import { getPendingFiles, setPendingFiles } from '../core/session'
import type { Category } from '../core/types'

export const meta: MetaFunction = ({ location }) => {
  const lang = langFromPath(location.pathname)
  return [
    { title: t(lang, 'tagline') },
    { name: 'description', content: t(lang, 'intro') },
    ...langs.map((l) => ({ tagName: 'link', rel: 'alternate', hrefLang: l, href: `/${l}/` })),
  ]
}

const icons = { image: Image, video: Video, audio: AudioLines, pdf: FileText }
const categories = Object.keys(icons) as Category[]

export default function Home() {
  const lang = langFromPath(useLocation().pathname)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  const [files, setFiles] = useState<File[]>(getPendingFiles)

  const drop = (next: File[]) => { setPendingFiles(next); setFiles(next) }
  const reset = () => { setQuery(''); setCategory(''); drop([]) }

  const matching = searchTools(lang, query, files.length ? toolsForFiles(files, tools) : tools)
    .filter((tool) => !category || tool.category === category)
  // solo le categorie che hanno almeno uno strumento
  const available = categories.filter((c) => tools.some((tool) => tool.category === c))

  return (
    <Page lang={lang} otherPath={`/${lang === 'it' ? 'en' : 'it'}/`}>
      <h1 className="mt-6 mb-6">{t(lang, 'drop')}</h1>
      <DropZone label={t(lang, 'chooseFile')} hint={t(lang, 'dropHere')} multiple onFiles={drop} />
      <p className="mt-4">{t(lang, 'free')}</p>

      <div className="relative mt-8">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t(lang, 'search')} aria-label={t(lang, 'search')} className="min-h-16 w-full rounded-full border-3 border-(--line) bg-(--surface) pr-5 pl-14 text-xl" />
      </div>
      <div role="group" aria-label={t(lang, 'categories')} className="mt-3 flex flex-wrap gap-2">
        {(['', ...available] as const).map((c) => (
          <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{t(lang, c || 'all')}</button>
        ))}
      </div>

      <p role="status" className="mt-6 min-h-6 font-semibold">
        {files.length > 0 && <>{t(lang, 'forFiles')} {files.map((f) => f.name).join(', ')}. </>}
        {(query || category || files.length > 0) && (matching.length ? `${t(lang, 'results')} ${matching.length}` : t(lang, 'noResults'))}
      </p>
      {(files.length > 0 || matching.length === 0) && <button type="button" className="btn mt-2" onClick={reset}>{t(lang, 'showAll')}</button>}

      {available.map((c, i) => {
        const list = matching.filter((tool) => tool.category === c)
        const Icon = icons[c]
        return list.length > 0 && (
          <section key={c} className="drawer enter mt-3" style={{ ['--c' as string]: `var(--${c})`, animationDelay: `${i * 50}ms` }}>
            <h2 className="mb-4">{t(lang, c)}</h2>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((tool) => (
                <li key={tool.id} className="grid">
                  <Link to={`/${lang}/${tool.text[lang].slug}`} className="card">
                    <span className="badge"><Icon aria-hidden /></span>
                    <span>
                      <span className="display block text-xl leading-tight font-extrabold">{tool.text[lang].title}</span>
                      <span className="block text-base leading-snug">{tool.text[lang].description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </Page>
  )
}
