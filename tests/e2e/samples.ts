import { readdirSync } from 'node:fs'
import type { Page } from '@playwright/test'
import type { ToolMeta } from '../../app/core/types'

export const tools: ToolMeta[] = await Promise.all(
  readdirSync('app/tools').map(async (id) => (await import(`../../app/tools/${id}/meta.ts`)).default),
)

/** A test file the tool accepts. */
export function sampleFor({ id, accept }: ToolMeta): string {
  if (id === 'pdf-images') return 'tests/fixtures/pdf/images.pdf' // the plain one has no images
  const found = [['.pdf', 'pagina.pdf'], ['.mp4', 'video.mp4'], ['.wav', 'tono.wav'], ['.png', 'trasparente.png'], ['.heic', 'rosso.heic']].find(([ext]) => accept.includes(ext))
  if (!found) throw new Error(`No test file for ${id}: add one in tests/fixtures`)
  return `tests/fixtures/${found[1]}`
}

/** By tool id: steps before pressing the action button, for tools that need one more. */
export const setup: Record<string, (page: Page) => Promise<void>> = {
  'pdf-password': (page) => page.getByLabel('Password', { exact: true }).fill('prova'),
}
