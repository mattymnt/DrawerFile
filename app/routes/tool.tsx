import { Check, Download, FileIcon, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useParams, Link, type MetaFunction } from 'react-router'
import { Compare } from '../components/Compare'
import { DropZone } from '../components/DropZone'
import { Page } from '../components/Layout'
import { formatSize, uniqueNames, zipFiles } from '../core/download'
import { langFromPath, t, type MessageKey } from '../core/i18n'
import { getTool, toolsForFiles } from '../core/registry'
import { runTool } from '../core/runner'
import { getPendingFiles, setPendingFiles } from '../core/session'
import { getToolUI } from '../core/tool-ui'
import { ToolError, type ErrorCode, type Lang, type ToolMeta } from '../core/types'

export const meta: MetaFunction = ({ location, params }) => {
  const lang = langFromPath(location.pathname)
  const tool = getTool(lang, params.slug!)
  if (!tool) return [{ title: t(lang, 'notFound') }]
  return [
    { title: tool.text[lang].title },
    { name: 'description', content: tool.text[lang].description },
    ...(['it', 'en'] as const).map((l) => ({ tagName: 'link', rel: 'alternate', hrefLang: l, href: `/${l}/${tool.text[l].slug}` })),
  ]
}

const errorText: Partial<Record<ErrorCode, MessageKey>> = {
  unreadable: 'errUnreadable', 'too-large': 'errTooLarge', 'no-space': 'errNoSpace', unsupported: 'errUnsupported',
}
type ResultFile = { name: string; size: number; url: string; note?: 'alreadyOptimized' }
type Pair = { before: string; after: string; name: string }
type State =
  | { step: 'ready'; error?: ErrorCode }
  | { step: 'busy'; ratio: number | null }
  | { step: 'done'; links: ResultFile[]; zip?: string; pair?: Pair }

export default function ToolRoute() {
  const { slug } = useParams()
  const lang = langFromPath(useLocation().pathname)
  const tool = getTool(lang, slug!)
  const other: Lang = lang === 'it' ? 'en' : 'it'
  if (!tool) {
    return (
      <Page lang={lang} otherPath={`/${other}/`}>
        <h1>{t(lang, 'notFound')}</h1>
        <p className="mt-6"><Link className="btn btn-solid" to={`/${lang}/`}>{t(lang, 'backHome')}</Link></p>
      </Page>
    )
  }
  return (
    <Page lang={lang} otherPath={`/${other}/${tool.text[other].slug}`}>
      <Workspace key={tool.id} tool={tool} lang={lang} />
    </Page>
  )
}

function Workspace({ tool, lang }: { tool: ToolMeta; lang: Lang }) {
  const ui = getToolUI(tool.id)
  const text = tool.text[lang]
  const [files, setFiles] = useState<File[]>([])
  const [options, setOptions] = useState(ui.defaultOptions)
  const [state, setState] = useState<State>({ step: 'ready' })
  const job = useRef<AbortController>(null)
  const doneTitle = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const waiting = getPendingFiles()
    if (waiting.length && toolsForFiles(waiting, [tool]).length) setFiles(waiting)
    return () => job.current?.abort()
  }, [tool])

  const urls = state.step === 'done' ? [...state.links.map((l) => l.url), ...(state.zip ? [state.zip] : []), ...(state.pair ? [state.pair.before] : [])] : []
  useEffect(() => () => urls.forEach(URL.revokeObjectURL), [urls.join()])
  useEffect(() => { if (state.step === 'done') doneTitle.current?.focus() }, [state.step])

  const pick = (next: File[]) => { setPendingFiles(next); setFiles(next); setState({ step: 'ready' }) }

  async function run() {
    const controller = (job.current = new AbortController())
    setState({ step: 'busy', ratio: null })
    try {
      const out = await runTool(tool.id, files, options, {
        signal: controller.signal,
        onProgress: (p) => setState({ step: 'busy', ratio: p.ratio }),
      })
      const names = uniqueNames(out.map((f) => f.name))
      const links = out.map((f, i) => ({ name: names[i], size: f.blob.size, url: URL.createObjectURL(f.blob), note: f.note }))
      const zip = out.length > 1 ? URL.createObjectURL(await zipFiles(out)) : undefined
      // shortcut: confronto solo sul primo file cambiato; un selettore se servirà vederli tutti
      const i = ui.compare ? out.findIndex((f) => !f.note) : -1
      const pair = i < 0 ? undefined : { before: URL.createObjectURL(files[i]), after: links[i].url, name: links[i].name }
      setState({ step: 'done', links, zip, pair })
    } catch (error) {
      setState({ step: 'ready', error: (error as Error).name === 'AbortError' ? undefined : error instanceof ToolError ? error.code : 'unknown' })
    }
  }

  const before = files.reduce((n, f) => n + f.size, 0)
  return (
    <>
      <div className="drawer enter" style={{ ['--c' as string]: `var(--${tool.category})` }}>
        <h1 className="mt-2 mb-3">{text.title}</h1>
        <p className="mb-5 max-w-prose text-lg font-medium">{text.description}</p>
        <div className="panel">
          {files.length === 0 ? (
            <DropZone label={t(lang, 'chooseFiles')} hint={t(lang, 'orDrag')} accept={tool.accept} multiple={tool.multiple} onFiles={pick}>
              <p className="text-sm text-(--muted)">{t(lang, 'accepted')} {tool.accept.map((a) => a.slice(1).toUpperCase()).join(', ')}</p>
            </DropZone>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <ul className="grid gap-2">
                  {files.map((f, i) => (
                    <li key={i} className="flex items-center gap-3 rounded-xl border border-(--hair) p-3">
                      <FileIcon size={20} aria-hidden className="flex-none" />
                      <span className="min-w-0 flex-1 truncate">{f.name}</span>
                      <span className="tabular-nums text-(--muted)">{formatSize(f.size, lang)}</span>
                    </li>
                  ))}
                </ul>
                {state.step !== 'busy' && <button type="button" className="btn mt-3" onClick={() => pick([])}>{t(lang, state.step === 'done' ? 'other' : 'remove')}</button>}
              </div>
              {state.step === 'done' ? (
                <div className="enter grid content-start gap-3">
                  <h2 ref={doneTitle} tabIndex={-1} className="flex items-center gap-2"><Check aria-hidden strokeWidth={3} />{t(lang, 'done')}</h2>
                  <p className="tabular-nums">{formatSize(before, lang)} → {formatSize(state.links.reduce((n, l) => n + l.size, 0), lang)}</p>
                  {state.zip && <a className="btn btn-solid" href={state.zip} download="files.zip"><Download size={18} aria-hidden />{t(lang, 'downloadAll')}</a>}
                  {state.links.map((l) => (
                    <div key={l.url} className="grid min-w-0 gap-1">
                      <a className={`btn min-w-0 ${state.zip ? '' : 'btn-solid'}`} href={l.url} download={l.name}>
                        <Download size={18} aria-hidden className="flex-none" /><span className="truncate">{t(lang, 'download')} {l.name}</span>
                      </a>
                      {l.note && <p className="text-sm">{t(lang, l.note)}</p>}
                    </div>
                  ))}
                  <button type="button" className="btn" onClick={() => setState({ step: 'ready' })}>{t(lang, 'again')}</button>
                </div>
              ) : (
                <div className="grid content-start gap-5">
                  <fieldset disabled={state.step === 'busy'} className="grid min-w-0 gap-5">
                    <ui.default files={files} value={options} onChange={setOptions} lang={lang} />
                  </fieldset>
                  {state.step === 'ready' && state.error && (
                    <p role="alert" className="flex gap-2 font-semibold text-(--danger)"><TriangleAlert aria-hidden className="flex-none" />{t(lang, errorText[state.error] ?? 'errUnknown')}</p>
                  )}
                  {state.step === 'busy' ? (
                    <div className="grid gap-3">
                      <p role="status">{t(lang, 'working')}</p>
                      <progress className="h-3 w-full accent-(--ink)" aria-label={t(lang, 'working')} value={state.ratio ?? undefined} />
                      <button type="button" className="btn" onClick={() => job.current?.abort()}>{t(lang, 'cancel')}</button>
                    </div>
                  ) : (
                    <button type="button" className="btn btn-solid text-lg" onClick={run}>{text.action}</button>
                  )}
                </div>
              )}
              {state.step === 'done' && state.pair && <Compare {...state.pair} lang={lang} />}
            </div>
          )}
        </div>
      </div>

      <section className="mt-12">
        <h2 className="mb-4">{t(lang, 'howTo')}</h2>
        <ol className="grid list-decimal gap-2 pl-6">{text.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      </section>
      <section className="mt-10">
        <h2 className="mb-4">{t(lang, 'questions')}</h2>
        {text.faq.map(({ q, a }) => (
          <details key={q} className="border-t border-(--hair) py-2">
            <summary className="flex min-h-11 items-center font-semibold">{q}</summary>
            <p className="pb-3">{a}</p>
          </details>
        ))}
      </section>
    </>
  )
}
