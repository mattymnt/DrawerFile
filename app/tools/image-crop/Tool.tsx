import { RotateCcw, RotateCw } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Choices } from '../../components/Choices'
import { usePreviewSrc } from '../../components/Preview'
import type { Lang } from '../../core/types'
import { drawTurned, formats, initialBox, lockOf, MIN, move, resize, setSize, type Box, type Corner, type Format } from './crop'

export type Options = { turns: number; format: Format; box: Box | null } // box null = quello iniziale del formato
export const defaultOptions: Options = { turns: 0, format: 'free', box: null }
export const ownPreview = true

const text = {
  it: { left: 'Ruota a sinistra', right: 'Ruota a destra', format: 'Formato', free: 'Libero', hint: 'Trascina il riquadro o i suoi angoli, oppure usa i cursori.', x: 'Da sinistra', y: 'Dall’alto', w: 'Larghezza', h: 'Altezza', image: 'Anteprima del ritaglio', noPreview: 'Anteprima non disponibile' },
  en: { left: 'Rotate left', right: 'Rotate right', format: 'Shape', free: 'Free', hint: 'Drag the box or its corners, or use the sliders.', x: 'From left', y: 'From top', w: 'Width', h: 'Height', image: 'Crop preview', noPreview: 'No preview available' },
}
const corners: Record<Corner, string> = { nw: 'top-0 left-0 cursor-nwse-resize border-t-4 border-l-4', ne: 'top-0 right-0 cursor-nesw-resize border-t-4 border-r-4', sw: 'bottom-0 left-0 cursor-nesw-resize border-b-4 border-l-4', se: 'right-0 bottom-0 cursor-nwse-resize border-r-4 border-b-4' }
const pct = (v: number) => `${v * 100}%`

export default function ToolOptions({ files, value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  const src = usePreviewSrc(files[0], true)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [image, setImage] = useState<HTMLImageElement>()
  const [size, setSizeOfPreview] = useState<{ width: number; height: number }>()
  const drag = useRef<{ x: number; y: number; box: Box; corner?: Corner }>(null)

  useEffect(() => {
    setImage(undefined)
    if (!src) return
    const next = new Image()
    next.onload = () => setImage(next)
    next.src = src
    return () => { next.onload = null }
  }, [src])

  useEffect(() => {
    if (!image || !canvas.current) return
    const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight))
    drawTurned(canvas.current, image, Math.round(image.naturalWidth * scale), Math.round(image.naturalHeight * scale), value.turns)
    setSizeOfPreview({ width: canvas.current.width, height: canvas.current.height })
  }, [image, value.turns])

  const box = size && (value.box ?? initialBox(size.width, size.height, value.format))
  const k = size ? lockOf(size.width, size.height, value.format) : null
  const set = (next: Box) => onChange({ ...value, box: next })
  const turn = (by: number) => onChange({ ...value, turns: (value.turns + by) % 4, box: null })

  const down = (corner?: Corner) => (e: PointerEvent) => {
    if (!box || e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, box, corner }
  }
  const moved = (e: PointerEvent) => {
    const from = drag.current
    if (!from) return
    const view = canvas.current!.getBoundingClientRect()
    const dx = (e.clientX - from.x) / view.width
    const dy = (e.clientY - from.y) / view.height
    set(from.corner ? resize(from.box, from.corner, dx, dy, k) : move(from.box, dx, dy))
  }
  const up = () => { drag.current = null }

  const slider = (side: keyof Box, max: number, change: (v: number) => Box) => (
    <label className="font-semibold">
      {t[side]} <span className="font-normal tabular-nums">{Math.round(box![side] * 100)}%</span>
      <input type="range" min={side === 'w' || side === 'h' ? Math.round(MIN * 100) : 0} max={Math.round(max * 100)} value={Math.round(box![side] * 100)} disabled={max <= 0} className="block min-h-11 w-full accent-(--ink)" onChange={(e) => set(change(Number(e.target.value) / 100))} />
    </label>
  )

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={() => turn(3)}><RotateCcw size={18} aria-hidden />{t.left}</button>
        <button type="button" className="btn" onClick={() => turn(1)}><RotateCw size={18} aria-hidden />{t.right}</button>
      </div>
      <Choices name="format" legend={t.format} list={formats} current={value.format} label={(v) => (v === 'free' ? t.free : v)} pick={(format) => onChange({ ...value, format, box: null })} />
      {src === '' && <p>{t.noPreview}</p>}
      <div className={`relative mx-auto w-fit overflow-hidden rounded-xl select-none ${box ? '' : 'hidden'}`}>
        <canvas ref={canvas} role="img" aria-label={t.image} className="block max-h-[60vh] max-w-full" />
        {box && (
          <div data-testid="crop-box" className="absolute cursor-move touch-none border-2 border-white shadow-[0_0_0_9999px_rgb(0_0_0/0.55)] outline outline-black" style={{ left: pct(box.x), top: pct(box.y), width: pct(box.w), height: pct(box.h) }} onPointerDown={down()} onPointerMove={moved} onPointerUp={up} onPointerCancel={up}>
            {(Object.keys(corners) as Corner[]).map((c) => (
              <span key={c} data-corner={c} className={`absolute size-11 max-h-1/2 max-w-1/2 touch-none border-white ${corners[c]}`} onPointerDown={down(c)} />
            ))}
          </div>
        )}
      </div>
      {box && (
        <div>
          <p className="mb-2 text-sm">{t.hint}</p>
          <div className="grid gap-x-4 sm:grid-cols-2">
            {slider('x', 1 - box.w, (v) => move(box, v - box.x, 0))}
            {slider('y', 1 - box.h, (v) => move(box, 0, v - box.y))}
            {slider('w', 1, (v) => setSize(box, 'w', v, k))}
            {slider('h', 1, (v) => setSize(box, 'h', v, k))}
          </div>
        </div>
      )}
    </>
  )
}
