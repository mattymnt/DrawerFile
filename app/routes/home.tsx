import { AudioLines, FileText, Image, Search, Video, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, type MetaFunction } from 'react-router'
import { DropZone } from '../components/DropZone'
import { Page } from '../components/Layout'
import { Preview } from '../components/Preview'
import { pageUrl } from '../core/site'
import { langFromPath, langs, t } from '../core/i18n'
import { searchTools, sortTools, tools, toolsForFiles } from '../core/registry'
import { getPendingFiles, setPendingFiles } from '../core/session'
import type { Category } from '../core/types'

export const meta: MetaFunction = ({ location }) => {
  const lang = langFromPath(location.pathname)
  return [
    { title: t(lang, 'tagline') },
    { name: 'description', content: t(lang, 'intro') },
    ...langs.map((l) => ({ tagName: 'link', rel: 'alternate', hrefLang: l, href: pageUrl(`/${l}/`) })),
  ]
}

const icons = { image: Image, video: Video, audio: AudioLines, pdf: FileText }
const categories = Object.keys(icons) as Category[]
const SHOWN = 6 // tools per drawer before "Show all"

export default function Home() {
  const lang = langFromPath(useLocation().pathname)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  const [files, setFiles] = useState<File[]>(getPendingFiles)

  const results = useRef<HTMLDivElement>(null)
  const [opened, setOpened] = useState<Category[]>([])

  const load = (next: File[]) => { setPendingFiles(next); flushSync(() => setFiles(next)) }
  const drop = (next: File[]) => {
    load(next)
    // scroll only if the first tool is not already fully visible: otherwise it looks like a random jump
    const first = results.current?.parentElement?.querySelector('.card')
    if (!first || first.getBoundingClientRect().bottom <= innerHeight) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    results.current?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
  }
  // the X disappears with the file: focus moves to the tools
  const clear = () => { load([]); results.current?.focus({ preventScroll: true }) }

  const matching = searchTools(lang, query, files.length ? toolsForFiles(files, tools) : tools)
    .filter((tool) => !category || tool.category === category)
  // whoever is looking for something sees every match
  const filtering = !!(query || category || files.length)
  const toggle = (c: Category, button: HTMLElement) => {
    const open = !opened.includes(c)
    flushSync(() => setOpened(open ? [...opened, c] : opened.filter((other) => other !== c)))
    if (open) button.parentElement!.querySelectorAll<HTMLElement>('.card')[SHOWN].focus()
  }
  // only categories with at least one tool
  const available = categories.filter((c) => tools.some((tool) => tool.category === c))

  return (
    <Page lang={lang} otherPath={`/${lang === 'it' ? 'en' : 'it'}/`}>
      <h1 className="mt-2 mb-4">{t(lang, 'drop')}</h1>
      <DropZone label={t(lang, 'chooseFile')} hint={t(lang, 'dropHere')} multiple compact onFiles={drop} />
      <p className="mt-3">{t(lang, 'free')}</p>

      <div className="relative mt-4">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t(lang, 'search')} aria-label={t(lang, 'search')} className="min-h-14 w-full rounded-full border-3 border-(--line) bg-(--surface) pr-5 pl-14 text-xl" />
      </div>
      <div role="group" aria-label={t(lang, 'categories')} className="mt-3 flex flex-wrap gap-2">
        {(['', ...available] as const).map((c) => (
          <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{t(lang, c || 'all')}</button>
        ))}
      </div>

      <div ref={results} tabIndex={-1} className="mt-3 flex scroll-mt-4 items-center gap-4">
        {files.length > 0 && <Preview key={files[0].name} file={files[0]} heic alt={`${t(lang, 'preview')} ${files[0].name}`} className="enter size-24 sm:size-32" />}
        <p role="status" className="min-h-6 min-w-0 font-semibold wrap-anywhere">
          {files.length > 0 && <>{t(lang, 'forFiles')} {files[0].name}{files.length > 1 && ` (${t(lang, 'moreFiles')} ${files.length - 1})`}. </>}
          {(query || category || files.length > 0) && (matching.length ? `${t(lang, 'results')} ${matching.length}` : t(lang, 'noResults'))}
        </p>
        {files.length > 0 && <button type="button" className="btn size-12 flex-none p-0" aria-label={t(lang, 'removeFile')} onClick={clear}><X size={20} aria-hidden /></button>}
      </div>

      {available.map((c, i) => {
        const list = sortTools(matching.filter((tool) => tool.category === c), lang)
        const open = opened.includes(c)
        const Icon = icons[c]
        return list.length > 0 && (
          <section key={c} className="drawer enter mt-3" style={{ ['--c' as string]: `var(--${c})`, animationDelay: `${i * 50}ms` }}>
            <h2 className="mb-4">{t(lang, c)}</h2>
            <ul id={`tools-${c}`} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((tool, n) => (
                // hidden and not left out: search engines find every link
                <li key={tool.id} className="grid" hidden={!filtering && !open && n >= SHOWN}>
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
            {!filtering && list.length > SHOWN && (
              <button type="button" className="btn mt-3" aria-expanded={open} aria-controls={`tools-${c}`} onClick={(e) => toggle(c, e.currentTarget)}>
                {open ? t(lang, 'showFewer') : `${t(lang, 'showAll')} ${list.length}`}
              </button>
            )}
          </section>
        )
      })}
    </Page>
  )
}
