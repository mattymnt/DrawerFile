import { expect, test, type Page } from '@playwright/test'

type Result = { stages: string[]; names?: string[]; text?: string; error?: string; code?: string; ms?: number }
const run = async (page: Page, id: string, abortAfter?: number): Promise<Result> => {
  await page.goto('http://127.0.0.1:4174/')
  await page.waitForFunction(() => 'run' in window)
  return page.evaluate(([i, a]) => (window as any).run(i, a), [id, abortAfter] as const)
}

test('avanzamento in ordine e file restituiti', async ({ page }) => {
  expect(await run(page, 'echo')).toEqual({ stages: ['reading', 'processing', 'saving'], names: ['ok-a.txt'], text: 'ciao' })
})

test('il codice di un ToolError resta, gli altri errori diventano unknown', async ({ page }) => {
  expect(await run(page, 'unreadable')).toMatchObject({ error: 'ToolError', code: 'unreadable' })
  expect(await run(page, 'crash')).toMatchObject({ error: 'ToolError', code: 'unknown' })
  expect(await run(page, 'non-esiste')).toMatchObject({ error: 'ToolError', code: 'unknown' })
})

test('annullare ferma subito anche un lavoro bloccato', async ({ page }) => {
  const r = await run(page, 'forever', 300)
  expect(r.error).toBe('AbortError')
  expect(r.ms).toBeLessThan(200)
})
