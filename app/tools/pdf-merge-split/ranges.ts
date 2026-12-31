import { parsePages } from '../pdf-to-image/pages'

/** "1-3, 5" → [[1, 2, 3], [5]]: one PDF per range. Empty = one per page. */
export function parseRanges(input: string, pages: number): number[][] {
  const parts = input.split(/[,;]/).map((p) => p.trim()).filter(Boolean)
  return parts.length ? parts.map((part) => parsePages(part, pages)) : Array.from({ length: pages }, (_, i) => [i + 1])
}
