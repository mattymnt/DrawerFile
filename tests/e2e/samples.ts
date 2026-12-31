import { readdirSync } from 'node:fs'
import type { ToolMeta } from '../../app/core/types'

export const tools: ToolMeta[] = await Promise.all(
  readdirSync('app/tools').map(async (id) => (await import(`../../app/tools/${id}/meta.ts`)).default),
)

/** Un file di prova che lo strumento accetta. */
export function sampleFor({ id, accept }: ToolMeta): string {
  const found = [['.pdf', 'pagina.pdf'], ['.mp4', 'video.mp4'], ['.wav', 'tono.wav'], ['.png', 'trasparente.png'], ['.heic', 'rosso.heic']].find(([ext]) => accept.includes(ext))
  if (!found) throw new Error(`Nessun file di prova per ${id}: aggiungine uno in tests/fixtures`)
  return `tests/fixtures/${found[1]}`
}
