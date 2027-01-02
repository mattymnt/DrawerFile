import type { Rect } from '../../core/pdfium'

export type Family = 'sans' | 'serif' | 'mono' // Arimo, Tinos, Cousine
export type Style = { size: number; color: string /* #rrggbb */; family: Family; bold: boolean; italic: boolean }
/** Coordinates: points, origin at the top left of the page as displayed. */
export type Edit = { id: string; page: number } & (
  | ({ kind: 'text'; x: number; y: number; text: string } & Style) // x, y: top left corner; \n = new line
  | { kind: 'image'; rect: Rect; file: File; signature: boolean }
  | { kind: 'highlight'; rects: Rect[]; color: string }
  | { kind: 'pen'; strokes: [number, number][][]; color: string; width: number }
  | { kind: 'shape'; shape: 'rect' | 'line'; from: [number, number]; to: [number, number]; color: string; width: number }
  | { kind: 'field'; annotation: number; value: string | boolean } // annotation: its place on the page
)
export type Options = { edits: Edit[]; flatten: boolean }
/** What is laid over the page: everything but the values typed in the fields. */
export type Addition = Exclude<Edit, { kind: 'field' }>
export const isAddition = (edit: Edit): edit is Addition => edit.kind !== 'field'

export const LINE_HEIGHT = 1.2 // times the font size, as in the editor on screen

/** The box around an edit. A text has no width here: it is measured on screen. */
export function bounds(edit: Edit): Rect {
  if (edit.kind === 'field') return { x: 0, y: 0, w: 0, h: 0 } // it stays where the file has it
  if (edit.kind === 'image') return edit.rect
  if (edit.kind === 'text') return { x: edit.x, y: edit.y, w: 0, h: edit.size * LINE_HEIGHT * edit.text.split('\n').length }
  const points: [number, number][] = edit.kind === 'highlight'
    ? edit.rects.flatMap((r): [number, number][] => [[r.x, r.y], [r.x + r.w, r.y + r.h]])
    : edit.kind === 'pen' ? edit.strokes.flat() : [edit.from, edit.to]
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}

export function translate(edit: Edit, dx: number, dy: number): Edit {
  const point = ([x, y]: [number, number]): [number, number] => [x + dx, y + dy]
  const rect = (r: Rect): Rect => ({ ...r, x: r.x + dx, y: r.y + dy })
  switch (edit.kind) {
    case 'field': return edit
    case 'text': return { ...edit, x: edit.x + dx, y: edit.y + dy }
    case 'image': return { ...edit, rect: rect(edit.rect) }
    case 'highlight': return { ...edit, rects: edit.rects.map(rect) }
    case 'pen': return { ...edit, strokes: edit.strokes.map((s) => s.map(point)) }
    case 'shape': return { ...edit, from: point(edit.from), to: point(edit.to) }
  }
}

/** New width and height for what has them; the other edits stay as they are. */
export function resize(edit: Edit, w: number, h: number): Edit {
  if (edit.kind === 'image') return { ...edit, rect: { ...edit.rect, w, h } }
  if (edit.kind === 'highlight') return { ...edit, rects: edit.rects.map((r) => ({ ...r, w, h })) }
  if (edit.kind !== 'shape') return edit
  const [[x, y], [x2, y2]] = [edit.from, edit.to]
  return { ...edit, to: [x + (Math.sign(x2 - x) || 1) * w, y + (Math.sign(y2 - y) || 1) * h] }
}
