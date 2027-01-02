import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { usePdfView, type PdfView } from '../../core/pdf-view'
import { t as message } from '../../core/i18n'
import type { Lang } from '../../core/types'
import { bounds, translate, type Edit, type Options } from './edits'
import { commit, redo, start, undo, type History } from './history'
import { ObjectList } from './ObjectList'
import { PageCanvas } from './PageCanvas'
import { Properties } from './Properties'
import { texts } from './text'
import { Toolbar } from './Toolbar'
import { useFonts } from './useFont'

export type { Options }
export const defaultOptions: Options = { edits: [], flatten: false }
export const ownPreview = true
export const unsaved = (options: Options) => options.edits.length > 0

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
  const [placing, setPlacing] = useState(false)
  const [zoom, setZoom] = useState(1)
  const root = useRef<HTMLDivElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const tag = useRef<string>(undefined)
  const prefix = useId()
  const count = useRef(0)
  const edits = history.now
  const edit = edits.find((e) => e.id === selected)
  const fonts = useFonts(edits.filter((e) => e.kind === 'text'))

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

  const addText = (x: number, y: number) => {
    const id = `${prefix}${++count.current}`
    flushSync(() => {
      change([...edits, { id, page, kind: 'text', x, y, text: t.text, size: 14, color: '#000000', family: 'sans', bold: false, italic: false }])
      setSelected(id)
      setPlacing(false)
    })
    const content = root.current!.querySelector<HTMLTextAreaElement>('#edit-content')!
    content.focus()
    content.select()
  }
  const addImage = async (file: File) => {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(console.error)
    if (!bitmap) return
    const size = view.sizes[page]
    const scale = Math.min(1, (size.width * 0.4) / bitmap.width, (size.height * 0.4) / bitmap.height)
    const w = bitmap.width * scale
    const h = bitmap.height * scale
    bitmap.close()
    const id = `${prefix}${++count.current}`
    flushSync(() => {
      change([...edits, { id, page, kind: 'image', rect: { x: (size.width - w) / 2, y: (size.height - h) / 2, w, h }, file, signature: false }])
      setSelected(id)
      setPlacing(false)
    })
    document.getElementById(`edit-${id}`)?.focus()
  }

  const keys = useRef<(e: KeyboardEvent) => void>(null)
  keys.current = (e) => {
    const target = e.target as HTMLElement
    if (target.matches('input:not([type=checkbox]), textarea, select')) return
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      step(e.shiftKey ? redo : undo)
    } else if (e.key === 'Delete' && selected) remove(selected)
    else if (e.key === 'Escape') {
      setSelected(undefined)
      setPlacing(false)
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
        t={t} placing={placing} zoom={zoom} canUndo={history.past.length > 0} canRedo={history.future.length > 0}
        onSelectTool={() => setPlacing(false)}
        onText={(withKeyboard) => (withKeyboard ? addText(view.sizes[page].width / 2 - 20, view.sizes[page].height / 2 - 10) : setPlacing(true))}
        onImage={() => picker.current!.click()}
        onUndo={() => step(undo)}
        onRedo={() => step(redo)}
        onZoom={(by) => setZoom((z) => Math.min(2, Math.max(0.5, z + by)))}
      />
      <input ref={picker} type="file" hidden data-testid="image-picker" accept=".png,.jpg,.jpeg,.webp" onChange={(e) => { const [file] = e.target.files!; if (file) addImage(file); e.target.value = '' }} />
      <p role="status" className="text-sm">{placing ? t.place : edit ? t.move : ''}</p>
      {edit && <Properties edit={edit} fonts={fonts} t={t} onChange={replace} onMove={(dx, dy, as) => move(edit.id, dx, dy, as)} onDelete={() => remove(edit.id)} />}
      <PageCanvas view={view} index={page} edits={edits.filter((e) => e.page === page)} selected={selected} placing={placing} zoom={zoom} t={t} onSelect={setSelected} onPlace={addText} onMove={move} />
      <div className="flex items-center justify-center gap-3">
        {arrow(t.previous, ChevronLeft, page - 1)}
        <p role="status" className="font-semibold tabular-nums">{t.page} {page + 1} {t.of} {view.pageCount}</p>
        {arrow(t.next, ChevronRight, page + 1)}
      </div>
      <ObjectList edits={edits} selected={selected} t={t} onPick={(e) => { setPage(e.page); setSelected(e.id) }} onDelete={remove} />
    </div>
  )
}
