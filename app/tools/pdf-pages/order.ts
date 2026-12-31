export type PageItem = { source: number; turns: 0 | 1 | 2 | 3 } // source: original page, from 0
export type Options = { pages: PageItem[] | null } // null = as in the file

/** Moves one page; unchanged if the place is outside the list. */
export function move(pages: PageItem[], from: number, to: number): PageItem[] {
  if (to < 0 || to >= pages.length) return pages
  const next = pages.filter((_, i) => i !== from)
  next.splice(to, 0, pages[from])
  return next
}
export const turn = (pages: PageItem[], at: number): PageItem[] =>
  pages.map((p, i) => (i === at ? { ...p, turns: ((p.turns + 1) % 4) as PageItem['turns'] } : p))
/** A PDF needs a page: the last one stays. */
export const remove = (pages: PageItem[], at: number): PageItem[] => (pages.length > 1 ? pages.filter((_, i) => i !== at) : pages)
