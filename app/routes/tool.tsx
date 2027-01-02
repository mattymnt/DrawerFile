import { ArrowDown, ArrowUp, Check, Download, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useBlocker, useLocation, useParams, Link, type MetaFunction } from 'react-router'
import { Compare } from '../components/Compare'
import { DropZone } from '../components/DropZone'
import { Page } from '../components/Layout'
import { Picture, Preview } from '../components/Preview'
import { seo } from '../core/seo'
import { pageUrl } from '../core/site'
import { assetSize, isCached } from '../core/assets'
import { formatSize, uniqueNames, zipFiles } from '../core/download'
import { langFromPath, t, type MessageKey } from '../core/i18n'
import { accepts, getTool, tools, toolsForFiles } from '../core/registry'
import { runTool } from '../core/runner'
import { getPendingFiles, setPendingFiles } from '../core/session'
import { getToolUI } from '../core/tool-ui'
import { ToolError, type ErrorCode, type FileFailure, type Lang, type Note, type ToolMeta } from '../core/types'

export const meta: MetaFunction = ({ location, params }) => {
  const lang = langFromPath(location.pathname)
  const tool = getTool(lang, params.slug!)
  if (!tool) return [{ title: t(lang, 'notFound') }]
  const { seoTitle, title, description } = tool.text[lang]
  const full = `${description}. ${t(lang, 'metaSuffix')}`
  return [
    ...seo(lang, { it: `/it/${tool.text.it.slug}`, en: `/en/${tool.text.en.slug}` }, seoTitle, full),
    {
      'script:ld+json': {
        '@context': 'https://schema.org', '@type': 'WebApplication', name: title, description: full,
        url: pageUrl(`/${lang}/${tool.text[lang].slug}`), inLanguage: lang, applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any', offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
      },
    },
  ]
}

const errorText: Partial<Record<ErrorCode, MessageKey>> = {
  unreadable: 'errUnreadable', 'too-large': 'errTooLarge', 'no-space': 'errNoSpace', unsupported: 'errUnsupported', animated: 'errAnimated', encrypted: 'errEncrypted', pages: 'errPages', 'no-audio': 'errNoAudio', 'target-too-small': 'errTarget', download: 'errDownload',
  'password-missing': 'errPasswordMissing', 'password-wrong': 'errPasswordWrong', 'no-images': 'errNoImages', 'no-text': 'errNoText', letters: 'errLetters', redaction: 'errRedaction', 'one-file': 'errOneFile', 'no-qr-text': 'errNoQrText', 'password-long': 'errPasswordLong', protected: 'errProtected',
}
const CONFIRM_OVER = 10_000_000 // bytes
// key tied to the file, not the position: when moved, focus stays on its button
const ids = new WeakMap<File, number>()
let lastId = 0
const idOf = (file: File) => ids.get(file) ?? (ids.set(file, ++lastId), lastId)

type ResultFile = { name: string; size: number; url: string; note?: Note; text?: string }
type Pair = { before: string; after: string; name: string }
type State =
  | { step: 'ready'; error?: { code: ErrorCode; file?: string } }
  | { step: 'confirm'; size: number }
  | { step: 'busy'; ratio: number | null }
  | { step: 'done'; links: ResultFile[]; failed: FileFailure[]; before: number; zip?: string; pair?: Pair; files: File[] }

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

// tested with the OCR tool: the only one with a text result
function TextResult({ text, name, lang }: { text: string; name: string; lang: Lang }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="grid min-w-0 gap-2">
      <pre tabIndex={0} aria-label={name} className="max-h-64 overflow-auto rounded-xl border border-(--hair) p-3 text-sm whitespace-pre-wrap wrap-anywhere">{text}</pre>
      <button type="button" className="btn justify-self-start" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), console.error)}>{t(lang, 'copy')}</button>
      <p role="status" className="sr-only">{copied ? t(lang, 'copied') : ''}</p>
    </div>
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
  const working = useRef<HTMLParagraphElement>(null)
  const confirm = useRef<HTMLParagraphElement>(null)
  const start = useRef<HTMLButtonElement>(null)
  const lastStep = useRef<State['step']>('ready')
  const panel = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const more = useRef<HTMLInputElement>(null)
  const [moved, setMoved] = useState('')
  const [rejected, setRejected] = useState<string[]>([])
  const [saved, setSaved] = useState<unknown>()
  const dirty = options !== saved && !!ui.unsaved?.(options)
  const blocker = useBlocker(dirty)

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(t(lang, 'leave'))) blocker.proceed()
    else blocker.reset()
  }, [blocker.state])
  useEffect(() => {
    if (!dirty) return
    const ask = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', ask)
    return () => removeEventListener('beforeunload', ask)
  }, [dirty])

  useEffect(() => {
    const waiting = getPendingFiles()
    if (waiting.length && toolsForFiles(waiting, [tool]).length) setFiles(waiting)
    return () => job.current?.abort()
  }, [tool])

  const urls = state.step === 'done' ? [...state.links.map((l) => l.url), ...(state.zip ? [state.zip] : []), ...(state.pair ? [state.pair.before] : [])] : []
  useEffect(() => () => urls.forEach(URL.revokeObjectURL), [urls.join()])
  // the focused element disappears at each step: without this the keyboard would restart from the top of the page
  useEffect(() => {
    if (state.step === lastStep.current) return
    lastStep.current = state.step
    ;({ ready: start, confirm, busy: working, done: doneTitle })[state.step].current?.focus()
  }, [state.step])

  const pick = (next: File[]) => {
    setPendingFiles(next)
    setFiles(next)
    if (ui.ownPreview) setOptions(ui.defaultOptions)
    setState({ step: 'ready' })
  }

  // the pressed button disappears: focus moves to the file list, or back to the chooser
  const choose = (all: File[], keep: File[] = []) => {
    const good = all.filter((f) => accepts(tool, f)) // with drag and drop the browser doesn't check the type
    flushSync(() => {
      setRejected(all.filter((f) => !good.includes(f)).map((f) => f.name))
      if (good.length) pick([...keep, ...good])
    })
    list.current?.focus()
  }
  const remove = () => {
    if (dirty && !window.confirm(t(lang, 'leave'))) return
    flushSync(() => { setRejected([]); pick([]) })
    panel.current?.querySelector('button')?.focus()
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= files.length) return
    const next = [...files]
    ;[next[from], next[to]] = [next[to], next[from]]
    setMoved(`${files[from].name}: ${t(lang, 'position')} ${to + 1}/${files.length}`)
    pick(next)
  }

  async function begin() {
    setState({ step: 'busy', ratio: null }) // right away: a double click must not start two jobs
    const cached = await Promise.all((ui.assets ?? []).map(isCached))
    const size = (ui.assets ?? []).reduce((sum, id, i) => sum + (cached[i] ? 0 : assetSize(id)), 0)
    if (size > CONFIRM_OVER) setState({ step: 'confirm', size })
    else await run()
  }

  async function run() {
    const controller = (job.current = new AbortController())
    setState({ step: 'busy', ratio: null })
    try {
      const results = await runTool(tool.id, files, options, {
        signal: controller.signal,
        onProgress: (p) => setState({ step: 'busy', ratio: p.ratio }),
      })
      // results are in the same order as the chosen files
      const out = results.flatMap((r, i) => ('error' in r ? [] : [{ ...r, source: files[i] }]))
      const failed = results.filter((r) => 'error' in r)
      const names = uniqueNames(out.map((f) => f.name))
      const links = await Promise.all(out.map(async (f, i) => ({ name: names[i], size: f.blob.size, url: URL.createObjectURL(f.blob), note: f.note, text: f.blob.type.startsWith('text/plain') ? await f.blob.text() : undefined })))
      // if there isn't enough memory for the ZIP, the single files can still be downloaded
      const zip = out.length > 1
        ? await zipFiles(out).then((blob) => URL.createObjectURL(blob), (error) => void console.error(error))
        : undefined
      // shortcut: comparison only on the first changed file; a selector if seeing all of them is needed
      const i = ui.compare ? out.findIndex((f) => !f.note || f.note === 'overTarget') : -1
      const pair = i < 0 ? undefined : { before: URL.createObjectURL(out[i].source), after: links[i].url, name: links[i].name }
      const made = out.map((f, i) => new File([f.blob], names[i], { type: f.blob.type }))
      setSaved(options)
      setState({ step: 'done', links, failed, before: out.reduce((n, f) => n + (f.from ?? f.source.size), 0), zip, pair, files: made })
    } catch (error) {
      setState({ step: 'ready', error: (error as Error).name === 'AbortError' ? undefined : error instanceof ToolError ? { code: error.code, file: error.file } : { code: 'unknown' } })
    }
  }

  const pair = state.step === 'done' ? state.pair : undefined
  // tools the result can be passed to without choosing it again
  const next = state.step === 'done' ? toolsForFiles(state.files, tools).filter((other) => other.id !== tool.id) : []
  const large = 'h-56 w-full'
  return (
    <>
      <div className="drawer enter" style={{ ['--c' as string]: `var(--${tool.category})` }}>
        <h1 className="mt-2 mb-3">{text.title}</h1>
        <p className="mb-5 max-w-prose text-lg font-medium">{text.description}</p>
        <div ref={panel} className="panel">
          {rejected.length > 0 && <p role="alert" className="mb-4 flex gap-2 font-semibold text-(--danger)"><TriangleAlert aria-hidden className="flex-none" /><span className="min-w-0 wrap-anywhere">{t(lang, 'rejected')} {rejected.join(', ')}</span></p>}
          {files.length === 0 ? (
            <DropZone label={t(lang, 'chooseFiles')} hint={t(lang, 'orDrag')} accept={tool.accept} multiple={tool.multiple} onFiles={choose}>
              <p className="text-sm text-(--muted)">{t(lang, 'accepted')} {tool.accept.map((a) => a.slice(1).toUpperCase()).join(', ')}</p>
            </DropZone>
          ) : (
            <div className={`grid gap-6 ${ui.ownPreview ? '' : 'md:grid-cols-2'}`}>
              <div className="min-w-0">
                {/* with a single file the comparison already shows before and after */}
                {files.length === 1 && !pair && !ui.ownPreview && <div className="mb-2"><Preview file={files[0]} heic alt={`${t(lang, 'preview')} ${files[0].name}`} className={large} /></div>}
                <ul ref={list} tabIndex={-1} aria-label={t(lang, 'chosenFiles')} className="grid gap-2">
                  {files.map((f, i) => (
                    <li key={idOf(f)} className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-(--hair) p-3">
                      {files.length > 1 && <Preview file={f} className="size-12" />}
                      <span className="min-w-0 flex-1 truncate">{f.name}</span>
                      <span className="tabular-nums text-(--muted)">{formatSize(f.size, lang)}</span>
                      {ui.reorder && files.length > 1 && state.step === 'ready' && (
                        <span className="ml-auto flex gap-1">
                          {/* aria-disabled and not disabled: at the ends focus must not disappear */}
                          <button type="button" className="btn px-0 min-w-11 aria-disabled:opacity-40" aria-disabled={i === 0} aria-label={`${t(lang, 'moveUp')}: ${f.name}`} onClick={() => move(i, i - 1)}><ArrowUp size={18} aria-hidden /></button>
                          <button type="button" className="btn px-0 min-w-11 aria-disabled:opacity-40" aria-disabled={i === files.length - 1} aria-label={`${t(lang, 'moveDown')}: ${f.name}`} onClick={() => move(i, i + 1)}><ArrowDown size={18} aria-hidden /></button>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                {ui.reorder && <p role="status" className="sr-only">{moved}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {ui.reorder && state.step === 'ready' && (
                    <>
                      <button type="button" className="btn" onClick={() => more.current?.click()}>{t(lang, 'addFiles')}</button>
                      <input ref={more} type="file" hidden multiple accept={tool.accept.join(',')} onChange={(e) => { if (e.target.files?.length) choose([...e.target.files], files); e.target.value = '' }} />
                    </>
                  )}
                  {state.step !== 'busy' && <button type="button" className="btn" onClick={remove}>{t(lang, state.step === 'done' ? 'other' : 'remove')}</button>}
                </div>
              </div>
              {state.step === 'done' ? (
                <div className="enter grid content-start gap-3">
                  <h2 ref={doneTitle} tabIndex={-1} className="flex items-center gap-2"><Check aria-hidden strokeWidth={3} />{t(lang, 'done')}</h2>
                  <p className="tabular-nums">{formatSize(state.before, lang)} → {formatSize(state.links.reduce((n, l) => n + l.size, 0), lang)}</p>
                  {state.failed.length > 0 && (
                    <div role="alert" className="grid gap-1 text-(--danger)">
                      <p className="flex gap-2 font-semibold"><TriangleAlert aria-hidden className="flex-none" />{t(lang, 'failed')} {state.failed.length}</p>
                      <ul className="grid gap-1 wrap-anywhere">
                        {state.failed.map((f, i) => <li key={i}>{f.name}: {t(lang, errorText[f.error] ?? 'errUnknown')}</li>)}
                      </ul>
                    </div>
                  )}
                  {state.zip && <a className="btn btn-solid" href={state.zip} download="files.zip"><Download size={18} aria-hidden />{t(lang, 'downloadAll')}</a>}
                  {state.links.length > 1 && !state.zip && <p>{t(lang, 'zipFailed')}</p>}
                  {state.links.length === 1 && !pair && state.files[0].type.startsWith('image/') && <Picture src={state.links[0].url} alt={`${t(lang, 'preview')} ${state.links[0].name}`} className={large} />}
                  {state.links.map((l) => (
                    <div key={l.url} className="grid min-w-0 gap-1">
                      <div className="flex min-w-0 items-center gap-3">
                        {state.links.length > 1 && <Picture src={l.url} className="size-12" />}
                        <a className={`btn min-w-0 flex-1 ${state.zip ? '' : 'btn-solid'}`} href={l.url} download={l.name}>
                          <Download size={18} aria-hidden className="flex-none" /><span className="truncate">{t(lang, 'download')} {l.name}</span>
                        </a>
                      </div>
                      {l.text !== undefined && <TextResult text={l.text} name={l.name} lang={lang} />}
                      {l.note && <p className="text-sm">{t(lang, l.note)}</p>}
                    </div>
                  ))}
                  {state.step === 'done' && next.length > 0 && (
                    <nav aria-labelledby="next-step" className="grid gap-2">
                      <h3 id="next-step" className="font-semibold">{t(lang, 'nextStep')}</h3>
                      <div className="flex flex-wrap gap-2">
                        {next.map((other) => (
                          <Link key={other.id} className="btn" to={`/${lang}/${other.text[lang].slug}`} onClick={() => setPendingFiles(state.files)}>{other.text[lang].title}</Link>
                        ))}
                      </div>
                    </nav>
                  )}
                  <button type="button" className="btn" onClick={() => setState({ step: 'ready' })}>{t(lang, 'again')}</button>
                </div>
              ) : (
                <div className="grid content-start gap-5">
                  <fieldset disabled={state.step !== 'ready'} className="grid min-w-0 gap-5">
                    <ui.default files={files} value={options} onChange={setOptions} lang={lang} />
                  </fieldset>
                  {state.step === 'ready' && state.error && (
                    <p role="alert" className="flex gap-2 font-semibold text-(--danger)"><TriangleAlert aria-hidden className="flex-none" /><span className="min-w-0 wrap-anywhere">{files.length > 1 && state.error.file && `${state.error.file}: `}{t(lang, errorText[state.error.code] ?? 'errUnknown')}</span></p>
                  )}
                  {state.step === 'busy' ? (
                    <div className="grid gap-3">
                      <p ref={working} tabIndex={-1} role="status">{t(lang, 'working')}</p>
                      <progress className="h-3 w-full accent-(--ink)" aria-label={t(lang, 'working')} value={state.ratio ?? undefined} />
                      <button type="button" className="btn" onClick={() => job.current?.abort()}>{t(lang, 'cancel')}</button>
                    </div>
                  ) : state.step === 'confirm' ? (
                    <div className="grid gap-3">
                      <p ref={confirm} tabIndex={-1}>{t(lang, 'confirmDownload')} <strong className="whitespace-nowrap tabular-nums">{formatSize(state.size, lang)}</strong></p>
                      <button type="button" className="btn btn-solid text-lg" onClick={run}>{t(lang, 'downloadAndStart')}</button>
                      <button type="button" className="btn" onClick={() => setState({ step: 'ready' })}>{t(lang, 'cancel')}</button>
                    </div>
                  ) : (
                    <button ref={start} type="button" className="btn btn-solid text-lg" onClick={begin}>{text.action}</button>
                  )}
                </div>
              )}
              {pair && <Compare {...pair} lang={lang} />}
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
