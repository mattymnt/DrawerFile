import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { usePdfView, type PdfView } from '../../core/pdf-view'
import { t as message } from '../../core/i18n'
import type { Lang } from '../../core/types'
import { bounds, isAddition, translate, type Edit, type Options } from './edits'
import { fontFile, missingLetters } from './fonts'
import { commit, redo, start, undo, type History } from './history'
import { ObjectList } from './ObjectList'
import { PageCanvas } from './PageCanvas'
import { SignatureDialog } from './SignatureDialog'
import type { Points } from './strokes'
import { Properties } from './Properties'
import { texts } from './text'
import { Toolbar, type Mode } from './Toolbar'
import { useFonts } from './useFont'

export type { Options }
export const defaultOptions: Options = { edits: [], flatten: false }
export const ownPreview = true
export const unsaved = (options: Options) => options.edits.length > 0 || options.flatten

type Props = { value: Options; onChange(v: Options): void; lang: Lang }

export default function ToolOptions({ files, ...props }: Props & { files: File[] }) {
  const { view, error } = usePdfView(files[0])
  // the error is shown by the page when the button is pressed
  if (error) return null
  if (!view) return <p role="status">{texts[props.lang].loading}</p>
  if (view.locked) return <p role="alert" className="font-semibold text-(--danger)">{message(props.lang, 'errProtected')}</p>
  return <Editor view={view} {...props} />
}

function Editor({ view, value, onChange, lang }: Props & { view: PdfView }) {
  const t = texts[lang]
  const [history, setHistory] = useState<History>(() => start(value.edits))
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<string>()
  const [mode, setMode] = useState<Mode>('select')
  // a new number each time: pressed again before the old dialog has reported closing, it still opens
  const [signing, setSigning] = useState(0)
  const [zoom, setZoom] = useState(1)
  const root = useRef<HTMLDivElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const tag = useRef<string>(undefined)
  const prefix = useId()
  const count = useRef(0)
  const edits = history.now
  const edit = edits.find((e) => e.id === selected)
  // the fields are written with the plain sans font: it is needed on screen and to check the letters
  const typed = edits.flatMap((e) => (e.kind === 'field' && typeof e.value === 'string' ? [e.value] : []))
  const fieldStyle = { size: 12, color: '#000000', family: 'sans', bold: false, italic: false } as const
  const fonts = useFonts([...edits.filter((e) => e.kind === 'text'), ...(view.form ? [fieldStyle] : [])])
  const sans = fonts.get(fontFile(fieldStyle))
  const missing = sans ? missingLetters(sans, typed.join('')) : ''

  const write = (next: History) => {
    setHistory(next)
    onChange({ ...value, edits: next.now })
  }
  /** Changes with the same tag one after the other (typing, arrows) are one step to undo. */
  const change = (next: Edit[], as?: string) => {
    write(as && tag.current === as ? { ...history, now: next, future: [] } : commit(history, next))
    tag.current = as
  }
  const step = (to: (h: History) => History) => {
    tag.current = undefined
    write(to(history))
  }
  const replace = (next: Edit, as?: string) => change(edits.map((e) => (e.id === next.id ? next : e)), as)
  const move = (id: string, dx: number, dy: number, as?: string) => {
    const found = edits.find((e) => e.id === id)!
    const { x, y } = bounds(found)
    const size = view.sizes[found.page]
    // the corner stays on the page, or the object could not be taken again
    const inside = (v: number, max: number) => Math.min(Math.max(0, max - 8), Math.max(0, v))
    replace(translate(found, inside(x + dx, size.width) - x, inside(y + dy, size.height) - y), as)
  }
  const remove = (id: string) => {
    flushSync(() => {
      change(edits.filter((e) => e.id !== id))
      setSelected(undefined)
    })
    root.current!.querySelector<HTMLElement>('[data-testid=page-frame]')!.focus()
  }

  /** Adds an edit to the page on screen and selects it. */
  const add = (next: (base: { id: string; page: number }) => Edit) => {
    const id = `${prefix}${++count.current}`
    flushSync(() => {
      change([...edits, next({ id, page })])
      setSelected(id)
    })
    return id
  }
  const fill = (changes: [number, string | boolean][]) => {
    const next = changes.map(([annotation, value]): Edit => ({ id: `field-${page}-${annotation}`, page, kind: 'field', annotation, value }))
    change([...edits.filter((e) => !next.some((n) => n.id === e.id)), ...next], next[0].id)
  }
  const latest = useRef<typeof add>(null)
  latest.current = add
  const addText = (x: number, y: number) => {
    flushSync(() => setMode('select'))
    add((base) => ({ ...base, kind: 'text', x, y, text: t.text, size: 14, color: '#000000', family: 'sans', bold: false, italic: false }))
    const content = root.current!.querySelector<HTMLTextAreaElement>('#edit-content')!
    content.focus()
    content.select()
  }
  const addImage = async (file: File, signature = false) => {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(console.error)
    if (!bitmap) return
    const size = view.sizes[page]
    const scale = Math.min(1, (signature ? Math.min(160, size.width * 0.4) : size.width * 0.4) / bitmap.width, (size.height * 0.4) / bitmap.height)
    const w = bitmap.width * scale
    const h = bitmap.height * scale
    bitmap.close()
    setMode('select')
    const id = latest.current!((base) => ({ ...base, kind: 'image', rect: { x: (size.width - w) / 2, y: (size.height - h) / 2, w, h }, file, signature }))
    document.getElementById(`edit-${id}`)?.focus()
  }
  const addMark = (kind: 'highlight' | 'pen' | 'rect' | 'line', points: Points) => {
    const [x1, y1] = points[0]
    const [x2, y2] = points.at(-1)!
    const id = add((base) =>
      kind === 'highlight' ? { ...base, kind, color: '#ffe000', rects: [{ x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(1, Math.abs(x2 - x1)), h: Math.max(8, Math.abs(y2 - y1)) }] }
        : kind === 'pen' ? { ...base, kind, color: '#000000', width: 2, strokes: [points] }
        : { ...base, kind: 'shape', shape: kind, color: '#d00000', width: 2, from: [x1, y1], to: [x2, y2] })
    return id
  }
  const choose = (next: Mode, withKeyboard: boolean) => {
    const { width, height } = view.sizes[page]
    if (!withKeyboard || next === 'select' || next === 'pen') return setMode(next)
    // from the keyboard: at the center, then moved and sized with the fields
    if (next === 'text') return addText(width / 2 - 20, height / 2 - 10)
    setMode('select')
    const id = addMark(next, [[width / 2 - 60, height / 2], [width / 2 + 60, height / 2 + (next === 'rect' ? 60 : next === 'highlight' ? 14 : 0)]])
    document.getElementById(`edit-${id}`)?.focus()
  }

  const keys = useRef<(e: KeyboardEvent) => void>(null)
  keys.current = (e) => {
    const target = e.target as HTMLElement
    if (signing) return
    if (target.matches('input:not([type=checkbox]), textarea, select')) return
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      step(e.shiftKey ? redo : undo)
    } else if (e.key === 'Delete' && selected) remove(selected)
    else if (e.key === 'Escape') {
      setSelected(undefined)
      setMode('select')
    }
  }
  useEffect(() => {
    const listen = (e: KeyboardEvent) => keys.current!(e)
    addEventListener('keydown', listen)
    return () => removeEventListener('keydown', listen)
  }, [])

  const turn = (to: number) => {
    if (to < 0 || to >= view.pageCount) return
    setPage(to)
    setSelected(undefined)
  }
  const arrow = (label: string, Icon: typeof ChevronLeft, to: number) => (
    <button type="button" className="btn min-w-11 px-0 aria-disabled:opacity-40" aria-label={label} aria-disabled={to < 0 || to >= view.pageCount} onClick={() => turn(to)}><Icon size={18} aria-hidden /></button>
  )

  return (
    <div ref={root} className="grid min-w-0 gap-4">
      {view.signatures > 0 && <p role="alert" className="font-semibold text-(--danger)">{t.signed}</p>}
      <Toolbar
        t={t} mode={mode} zoom={zoom} canUndo={history.past.length > 0} canRedo={history.future.length > 0}
        onMode={choose}
        onImage={() => picker.current!.click()}
        onSignature={() => setSigning((n) => n + 1)}
        onUndo={() => step(undo)}
        onRedo={() => step(redo)}
        onZoom={(by) => setZoom((z) => Math.min(2, Math.max(0.5, z + by)))}
      />
      <input ref={picker} type="file" hidden data-testid="image-picker" accept=".png,.jpg,.jpeg,.webp" onChange={(e) => { const [file] = e.target.files!; if (file) addImage(file); e.target.value = '' }} />
      <p role="status" className="text-sm">{mode === 'text' ? t.place : mode !== 'select' ? t.drawOn : edit ? t.move : ''}</p>
      {edit && <Properties edit={edit} fonts={fonts} t={t} onChange={replace} onMove={(dx, dy, as) => move(edit.id, dx, dy, as)} onDelete={() => remove(edit.id)} />}
      <PageCanvas view={view} index={page} edits={edits.filter((e) => e.page === page)} selected={selected} mode={mode} zoom={zoom} t={t} onSelect={setSelected} onPlace={addText} onDraw={(points) => mode !== 'select' && mode !== 'text' && addMark(mode, points)} onMove={move} onField={fill} />
      {missing && <p role="alert" className="font-semibold text-(--danger)">{t.missing} {missing}</p>}
      {view.form && (
        <label className="flex min-h-11 items-center gap-2 font-semibold">
          <input type="checkbox" className="size-5 accent-(--ink)" checked={value.flatten} onChange={(e) => onChange({ ...value, edits, flatten: e.target.checked })} />
          {t.flatten}
        </label>
      )}
      <div className="flex items-center justify-center gap-3">
        {arrow(t.previous, ChevronLeft, page - 1)}
        <p role="status" className="font-semibold tabular-nums">{t.page} {page + 1} {t.of} {view.pageCount}</p>
        {arrow(t.next, ChevronRight, page + 1)}
      </div>
      {signing > 0 && <SignatureDialog key={signing} t={t} onDone={(file) => addImage(file, true)} onClose={() => setSigning(0)} />}
      <ObjectList edits={edits.filter(isAddition)} selected={selected} t={t} onPick={(e) => { setPage(e.page); setSelected(e.id) }} onDelete={remove} />
    </div>
  )
}
