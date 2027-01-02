import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { PdfView } from '../../core/pdf-view'
import { LINE_HEIGHT, type Edit } from './edits'
import { nameOf } from './names'
import type { Text } from './text'
import { family } from './useFont'

const MAX_PIXELS = 16_000_000

type Props = {
  view: PdfView
  index: number
  edits: Edit[] // of this page
  selected?: string
  placing: boolean
  zoom: number
  t: Text
  onSelect(id?: string): void
  onPlace(x: number, y: number): void
  onMove(id: string, dx: number, dy: number, tag?: string): void
}

export function PageCanvas({ view, index, edits, selected, placing, zoom, t, onSelect, onPlace, onMove }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [available, setAvailable] = useState(0)
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; dx: number; dy: number }>()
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
    onSelect(id)
    setDrag({ id, x: e.clientX, y: e.clientY, dx: 0, dy: 0 })
  }
  const moved = (e: PointerEvent) => drag && setDrag({ ...drag, dx: (e.clientX - drag.x) / scale, dy: (e.clientY - drag.y) / scale })
  const up = () => {
    if (drag && (drag.dx || drag.dy)) onMove(drag.id, drag.dx, drag.dy)
    setDrag(undefined)
  }

  return (
    // tabIndex: a scrolling area must be reachable with the keyboard
    <div ref={frame} tabIndex={0} role="group" aria-label={t.pageArea} data-testid="page-frame" className="max-h-[70vh] min-w-0 overflow-auto rounded-xl border border-(--hair)">
      <div
        data-testid="page"
        className={`relative overflow-hidden bg-white ${placing ? 'cursor-crosshair' : ''}`}
        style={{ width: cssWidth, height: height * scale }}
        onClick={(e) => {
          if (!placing) return
          const box = e.currentTarget.getBoundingClientRect()
          onPlace((e.clientX - box.left) / scale, (e.clientY - box.top) / scale)
        }}
        onPointerDown={() => placing || onSelect(undefined)}
      >
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        {edits.map((edit) => {
          const shift = drag?.id === edit.id ? drag : { dx: 0, dy: 0 }
          const at = edit.kind === 'text' ? { x: edit.x, y: edit.y } : edit.kind === 'image' ? edit.rect : undefined
          if (!at) return null
          return (
            <button
              key={edit.id}
              id={`edit-${edit.id}`}
              type="button"
              aria-label={nameOf(edit, t)}
              aria-pressed={selected === edit.id}
              className={`absolute block min-h-2 min-w-2 cursor-move touch-none p-0 text-left ${selected === edit.id ? 'outline-2 outline-offset-2 outline-(--focus)' : ''} ${placing ? 'pointer-events-none' : ''}`}
              style={{ left: (at.x + shift.dx) * scale, top: (at.y + shift.dy) * scale }}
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
              ) : edit.kind === 'image' && (
                <Picture file={edit.file} width={edit.rect.w * scale} height={edit.rect.h * scale} />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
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
