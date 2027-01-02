import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Choices } from '../../components/Choices'
import { signatureFromStrokes, signatureFromText, type Points } from './strokes'
import type { Text } from './text'

const WIDTH = 450
const HEIGHT = 150
const ways = ['type', 'draw', 'upload'] as const

/** The signature lives only in memory: nothing here is saved. */
export function SignatureDialog({ t, onDone, onClose }: { t: Text; onDone(file: File): void; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const strokes = useRef<Points[]>([])
  const drawing = useRef(false)
  const [way, setWay] = useState<(typeof ways)[number]>('type')
  const [name, setName] = useState('')
  const [drawn, setDrawn] = useState(false)

  useEffect(() => dialog.current!.showModal(), [])

  const point = (e: PointerEvent): [number, number] => {
    const box = canvas.current!.getBoundingClientRect()
    return [((e.clientX - box.left) * WIDTH) / box.width, ((e.clientY - box.top) * HEIGHT) / box.height]
  }
  const draw = (e: PointerEvent) => {
    const stroke = strokes.current.at(-1)!
    const ctx = canvas.current!.getContext('2d')!
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    const from = stroke.at(-1)
    const to = point(e)
    stroke.push(to)
    ctx.beginPath()
    ctx.moveTo(...(from ?? to))
    ctx.lineTo(...to)
    ctx.stroke()
  }
  const clear = () => {
    strokes.current = []
    canvas.current!.getContext('2d')!.clearRect(0, 0, WIDTH, HEIGHT)
    setDrawn(false)
  }
  const insert = async () => {
    const file = way === 'type' ? await signatureFromText(name.trim()) : await signatureFromStrokes(strokes.current)
    dialog.current!.close()
    onDone(file)
  }

  return (
    <dialog ref={dialog} aria-labelledby="signature-title" onClose={onClose} className="panel m-auto w-[min(100%-1rem,32rem)] border-2 border-(--line) backdrop:bg-black/60">
      <div className="grid gap-4">
        <h2 id="signature-title">{t.signature}</h2>
        <p className="text-sm">{t.notCertified}</p>
        <Choices name="signature-way" legend={t.how} list={ways} current={way} label={(v) => t[v]} pick={(v) => { strokes.current = []; setDrawn(false); setWay(v) }} />
        {way === 'type' && (
          <label className="font-semibold">
            {t.yourName}
            <input className="block min-h-11 w-full rounded-lg border-2 border-(--line) bg-(--surface) px-3 text-3xl italic" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        )}
        {way === 'draw' && (
          <>
            <canvas
              ref={canvas}
              width={WIDTH}
              height={HEIGHT}
              role="img"
              aria-label={t.drawHere}
              className="w-full touch-none rounded-lg border-2 border-dashed border-black bg-white"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = true; strokes.current.push([]); draw(e); setDrawn(true) }}
              onPointerMove={(e) => drawing.current && draw(e)}
              onPointerUp={() => (drawing.current = false)}
              onPointerCancel={() => (drawing.current = false)}
            />
            <button type="button" className="btn justify-self-start" onClick={clear}>{t.clear}</button>
          </>
        )}
        {way === 'upload' && (
          <label className="font-semibold">
            {t.picture}
            <input type="file" accept=".png,.jpg,.jpeg,.webp" className="block min-h-11 w-full" onChange={(e) => { const [file] = e.target.files!; if (file) { dialog.current!.close(); onDone(file) } }} />
          </label>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn" onClick={() => dialog.current!.close()}>{t.close}</button>
          {way !== 'upload' && <button type="button" className="btn btn-solid aria-disabled:opacity-40" aria-disabled={way === 'type' ? !name.trim() : !drawn} onClick={() => (way === 'type' ? name.trim() : drawn) && insert()}>{t.insert}</button>}
        </div>
      </div>
    </dialog>
  )
}
