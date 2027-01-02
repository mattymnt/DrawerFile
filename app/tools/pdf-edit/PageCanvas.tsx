import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { PdfView } from '../../core/pdf-view'
import { bounds, LINE_HEIGHT, translate, type Edit } from './edits'
import { nameOf } from './names'
import { simplify, type Points } from './strokes'
import type { Text } from './text'
import type { Mode } from './Toolbar'
import { family } from './useFont'

const MAX_PIXELS = 16_000_000

type Props = {
  view: PdfView
  index: number
  edits: Edit[] // of this page
  selected?: string
  mode: Mode
  zoom: number
  t: Text
  onSelect(id?: string): void
  onPlace(x: number, y: number): void
  /** a drag with a drawing tool: every point for the pen, first and last for the rest */
  onDraw(points: Points): void
  onMove(id: string, dx: number, dy: number, tag?: string): void
}

export function PageCanvas({ view, index, edits, selected, mode, zoom, t, onSelect, onPlace, onDraw, onMove }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [available, setAvailable] = useState(0)
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; dx: number; dy: number }>()
  const [draft, setDraft] = useState<Points>()
  const drawing = mode !== 'select' && mode !== 'text'
  const placing = mode === 'text'
  const { width, height } = view.sizes[index]
  const cssWidth = available * zoom
  const scale = cssWidth / width

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width))
    observer.observe(frame.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!cssWidth) return
    let gone = false
    const wanted = (cssWidth * devicePixelRatio) / width
    view.render(index, Math.min(wanted, Math.sqrt(MAX_PIXELS / (width * height)))).then((bitmap) => {
      if (gone) return bitmap.close()
      const element = canvas.current!
      element.width = bitmap.width
      element.height = bitmap.height
      element.getContext('2d')!.drawImage(bitmap, 0, 0)
      bitmap.close()
    }, console.error)
    return () => { gone = true }
  }, [view, index, cssWidth])

  const down = (id: string) => (e: PointerEvent) => {
    if (e.button !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ id, x: e.clientX, y: e.clientY, dx: 0, dy: 0 })
  }
  const moved = (e: PointerEvent) => drag && setDrag({ ...drag, dx: (e.clientX - drag.x) / scale, dy: (e.clientY - drag.y) / scale })
  const up = () => {
    // selected on release: the properties appear above the page and would move it during the drag
    if (drag) onSelect(drag.id)
    if (drag && (drag.dx || drag.dy)) onMove(drag.id, drag.dx, drag.dy)
    setDrag(undefined)
  }

  const at = (e: PointerEvent): [number, number] => {
    const box = e.currentTarget.getBoundingClientRect()
    return [(e.clientX - box.left) / scale, (e.clientY - box.top) / scale]
  }
  const finish = () => {
    if (!draft) return
    const first = draft[0]
    const last = draft.at(-1)!
    // a click without dragging draws nothing, except a dot with the pen
    if (mode === 'pen') onDraw(simplify(draft, 0.5))
    else if (Math.hypot(last[0] - first[0], last[1] - first[1]) * scale > 4) onDraw([first, last])
    setDraft(undefined)
  }

  return (
    // tabIndex: a scrolling area must be reachable with the keyboard
    <div ref={frame} tabIndex={0} role="group" aria-label={t.pageArea} data-testid="page-frame" className="max-h-[70vh] min-w-0 overflow-auto rounded-xl border border-(--hair)">
      <div
        data-testid="page"
        className={`relative overflow-hidden bg-white ${mode !== 'select' ? 'cursor-crosshair' : ''} ${drawing ? 'touch-none' : ''}`}
        style={{ width: cssWidth, height: height * scale }}
        onClick={(e) => {
          if (!placing) return
          const box = e.currentTarget.getBoundingClientRect()
          onPlace((e.clientX - box.left) / scale, (e.clientY - box.top) / scale)
        }}
        onPointerDown={(e) => {
          if (mode === 'select') return onSelect(undefined)
          if (!drawing || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          setDraft([at(e)])
        }}
        onPointerMove={(e) => {
          if (!draft) return
          const point = at(e)
          setDraft((now) => now && (mode === 'pen' ? [...now, point] : [now[0], point]))
        }}
        onPointerUp={finish}
        onPointerCancel={() => setDraft(undefined)}
      >
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        {edits.map((original) => {
          const shift = drag?.id === original.id ? drag : { dx: 0, dy: 0 }
          const edit = translate(original, shift.dx, shift.dy)
          const box = bounds(edit)
          // strokes stick out of their points by half their width
          const pad = edit.kind === 'pen' || edit.kind === 'shape' ? Math.max(edit.width / 2, 4) : 0
          const plain = edit.kind === 'text' || edit.kind === 'image'
          return (
            <button
              key={edit.id}
              id={`edit-${edit.id}`}
              type="button"
              aria-label={nameOf(edit, t)}
              aria-pressed={selected === edit.id}
              className={`absolute block min-h-2 min-w-2 cursor-move touch-none p-0 text-left ${selected === edit.id ? 'outline-2 outline-offset-2 outline-(--focus)' : ''} ${mode !== 'select' ? 'pointer-events-none' : ''} ${edit.kind === 'highlight' ? 'mix-blend-multiply' : ''}`}
              style={{ left: (box.x - pad) * scale, top: (box.y - pad) * scale, ...(!plain && { width: (box.w + pad * 2) * scale, height: (box.h + pad * 2) * scale }) }}
              onClick={() => onSelect(edit.id)}
              onPointerDown={down(edit.id)}
              onPointerMove={moved}
              onPointerUp={up}
              onPointerCancel={() => setDrag(undefined)}
              onKeyDown={(e) => {
                const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
                if (!step) return
                e.preventDefault()
                const by = e.shiftKey ? 10 : 1
                onMove(edit.id, step[0] * by, step[1] * by, `arrows-${edit.id}`)
              }}
            >
              {edit.kind === 'text' ? (
                <span className="block whitespace-pre" style={{ font: `${edit.size * scale}px/${LINE_HEIGHT} ${family(edit)}`, color: edit.color, fontKerning: 'none', fontVariantLigatures: 'none', minHeight: edit.size * LINE_HEIGHT * scale }}>{edit.text}</span>
              ) : edit.kind === 'image' ? (
                <Picture file={edit.file} width={edit.rect.w * scale} height={edit.rect.h * scale} />
              ) : (
                <svg aria-hidden className="block size-full overflow-visible" viewBox={`${box.x - pad} ${box.y - pad} ${Math.max(1, box.w + pad * 2)} ${Math.max(1, box.h + pad * 2)}`} preserveAspectRatio="none">
                  {edit.kind === 'highlight' ? edit.rects.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={edit.color} />) : <Strokes edit={edit} />}
                </svg>
              )}
            </button>
          )
        })}
        {draft && (
          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 ${width} ${height}`}>
            {mode === 'highlight' ? <rect {...boxOf(draft)} fill="#ffe000" opacity={0.5} />
              : mode === 'rect' ? <rect {...boxOf(draft)} fill="none" stroke="#000" strokeWidth={2} />
              : <polyline points={draft.join(' ')} fill="none" stroke="#000" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />}
          </svg>
        )}
      </div>
    </div>
  )
}

const boxOf = ([[x1, y1], [x2, y2] = [x1, y1]]: Points) => ({ x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1) })

function Strokes({ edit }: { edit: Edit & { kind: 'pen' | 'shape' } }) {
  const line = { fill: 'none', stroke: edit.color, strokeWidth: edit.width, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  if (edit.kind === 'shape' && edit.shape === 'rect') return <rect {...boxOf([edit.from, edit.to])} {...line} />
  const strokes = edit.kind === 'pen' ? edit.strokes : [[edit.from, edit.to]]
  return strokes.map((points, i) => <polyline key={i} points={(points.length > 1 ? points : [...points, ...points]).join(' ')} {...line} />)
}

function Picture({ file, width, height }: { file: File; width: number; height: number }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    const url = URL.createObjectURL(file)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img src={src} alt="" draggable={false} className="block max-w-none" style={{ width, height }} />
}
