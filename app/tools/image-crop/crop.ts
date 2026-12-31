import { ratios } from '../image-resize/Tool'

export const formats = ['free', ...ratios] as const
export type Format = (typeof formats)[number]
/** Frazioni (0-1) dell'immagine già ruotata: non dipendono dalle misure dell'anteprima. */
export type Box = { x: number; y: number; w: number; h: number }
export type Corner = 'nw' | 'ne' | 'sw' | 'se'
export const MIN = 0.02

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

/** Rapporto larghezza/altezza del riquadro espresso in frazioni; null = libero. */
export function lockOf(width: number, height: number, format: Format): number | null {
  if (format === 'free') return null
  const [a, b] = format.split(':').map(Number)
  return (a / b) * (height / width)
}

export function initialBox(width: number, height: number, format: Format): Box {
  const k = lockOf(width, height, format)
  const w = k === null ? 1 : Math.min(1, k)
  const h = k === null ? 1 : Math.min(1, 1 / k)
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h }
}

export const move = (box: Box, dx: number, dy: number): Box =>
  ({ ...box, x: clamp(box.x + dx, 0, 1 - box.w), y: clamp(box.y + dy, 0, 1 - box.h) })

/** Trascina un angolo: quello opposto resta fermo. */
export function resize(box: Box, corner: Corner, dx: number, dy: number, k: number | null): Box {
  const left = corner[1] === 'w'
  const top = corner[0] === 'n'
  const maxW = left ? box.x + box.w : 1 - box.x
  const maxH = top ? box.y + box.h : 1 - box.y
  let w = box.w + (left ? -dx : dx)
  let h = box.h + (top ? -dy : dy)
  if (k === null) {
    w = clamp(w, MIN, maxW)
    h = clamp(h, MIN, maxH)
  } else {
    w = clamp(Math.max(w, h * k), MIN, Math.min(maxW, maxH * k))
    h = w / k
  }
  return { x: left ? box.x + box.w - w : box.x, y: top ? box.y + box.h - h : box.y, w, h }
}

/** Misura scelta dal cursore: il riquadro si sposta quanto serve per starci. */
export function setSize(box: Box, side: 'w' | 'h', value: number, k: number | null): Box {
  let w = side === 'w' ? value : k === null ? box.w : value * k
  let h = side === 'h' ? value : k === null ? box.h : value / k
  if (k !== null) {
    const fit = Math.min(1, 1 / w, 1 / h)
    w *= fit
    h *= fit
  }
  return move({ ...box, w, h }, 0, 0)
}

export function toPixels(box: Box, width: number, height: number) {
  const x = clamp(Math.round(box.x * width), 0, width - 1)
  const y = clamp(Math.round(box.y * height), 0, height - 1)
  return { x, y, width: clamp(Math.round(box.w * width), 1, width - x), height: clamp(Math.round(box.h * height), 1, height - y) }
}

/** Disegna l'immagine ruotata di `turns` quarti di giro in senso orario, ridimensionando il canvas. */
export function drawTurned(canvas: HTMLCanvasElement | OffscreenCanvas, source: CanvasImageSource, width: number, height: number, turns: number) {
  const side = turns % 2 === 1
  canvas.width = side ? height : width
  canvas.height = side ? width : height
  const ctx = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate((turns * Math.PI) / 2)
  ctx.drawImage(source, -width / 2, -height / 2, width, height)
  return ctx
}
