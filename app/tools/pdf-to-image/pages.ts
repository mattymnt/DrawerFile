import { ToolError } from '../../core/types'

/** "1-3, 5" → [1, 2, 3, 5]; vuoto = tutte. Intervalli fuori dal documento o scritti male: errore. */
export function parsePages(text: string, total: number): number[] {
  const picked = new Set<number>()
  for (const part of text.split(/[,;]/).map((p) => p.trim()).filter(Boolean)) {
    const range = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(part)
    const from = Number(range?.[1])
    const to = Number(range?.[2] ?? range?.[1])
    if (!range || from < 1 || to < from || to > total) throw new ToolError('pages')
    for (let n = from; n <= to; n++) picked.add(n)
  }
  return picked.size ? [...picked].sort((a, b) => a - b) : Array.from({ length: total }, (_, i) => i + 1)
}
