export type Points = [number, number][]

/** Ramer-Douglas-Peucker: drops the points that are within `tolerance` of the line around them. */
export function simplify(points: Points, tolerance: number): Points {
  if (points.length < 3) return points
  const [ax, ay] = points[0]
  const [bx, by] = points.at(-1)!
  const length = Math.hypot(bx - ax, by - ay)
  let far = 0
  let at = 0
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]
    const distance = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay)
    if (distance > far) [far, at] = [distance, i]
  }
  if (far <= tolerance) return [points[0], points.at(-1)!]
  return [...simplify(points.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(points.slice(at), tolerance)]
}

const SCALE = 3
const PAD = 6

async function png(canvas: HTMLCanvasElement) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  return new File([blob!], 'signature.png', { type: 'image/png' })
}
function sheet(width: number, height: number) {
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil((width + PAD * 2) * SCALE), height: Math.ceil((height + PAD * 2) * SCALE) })
  const ctx = canvas.getContext('2d')!
  ctx.scale(SCALE, SCALE)
  return { canvas, ctx }
}

/** A typed name as a transparent picture. */
export async function signatureFromText(text: string): Promise<File> {
  const font = 'italic 48px Figtree, cursive'
  await document.fonts.load(font, text)
  const measure = document.createElement('canvas').getContext('2d')!
  measure.font = font
  const { canvas, ctx } = sheet(measure.measureText(text).width + 12, 64)
  ctx.font = font
  ctx.textBaseline = 'middle'
  ctx.fillText(text, PAD, PAD + 32)
  return png(canvas)
}

/** What was drawn, cropped to its size, transparent around. */
export function signatureFromStrokes(strokes: Points[]): Promise<File> {
  const all = strokes.flat()
  const x = Math.min(...all.map((p) => p[0]))
  const y = Math.min(...all.map((p) => p[1]))
  const { canvas, ctx } = sheet(Math.max(...all.map((p) => p[0])) - x, Math.max(...all.map((p) => p[1])) - y)
  ctx.lineWidth = 3
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const stroke of strokes) {
    ctx.beginPath()
    for (const [px, py] of stroke) ctx.lineTo(px - x + PAD, py - y + PAD)
    if (stroke.length === 1) ctx.lineTo(stroke[0][0] - x + PAD, stroke[0][1] - y + PAD)
    ctx.stroke()
  }
  return png(canvas)
}
