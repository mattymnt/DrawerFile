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
)
export type Options = { edits: Edit[]; flatten: boolean }

export const LINE_HEIGHT = 1.2 // times the font size, as in the editor on screen
