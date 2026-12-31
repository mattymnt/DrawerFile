import AxeBuilder from '@axe-core/playwright'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { readdirSync } from 'node:fs'
import type { ToolMeta } from '../../app/core/types'

const tools: ToolMeta[] = await Promise.all(
  readdirSync('app/tools').map(async (id) => (await import(`../../app/tools/${id}/meta.ts`)).default),
)
const samples: Partial<Record<ToolMeta['category'], string>> = { image: 'tests/fixtures/trasparente.png', pdf: 'tests/fixtures/trasparente.png', video: 'tests/fixtures/video.mp4', audio: 'tests/fixtures/tono.wav' }

/** Richieste vietate e violazioni CSP di pagina, worker e service worker. */
async function watch(context: BrowserContext, page: Page, baseURL: string) {
  const problems: string[] = []
  context.on('request', (r) => {
    const url = new URL(r.url())
    if (url.protocol.startsWith('http') && url.origin !== new URL(baseURL).origin) problems.push(`altro sito: ${url}`)
    if (r.method() !== 'GET' || r.postDataBuffer()?.length) problems.push(`invio: ${r.method()} ${url}`)
  })
  page.on('console', (m) => /content security policy/i.test(m.text()) && problems.push(m.text()))
  await page.exposeFunction('cspProblem', (s: string) => problems.push(s))
  await page.addInitScript(() =>
    addEventListener('securitypolicyviolation', (e) => (window as any).cspProblem(`${e.violatedDirective}: ${e.blockedURI}`)))
  return problems
}
async function run(page: Page, slug: string, action: string, file: string, format?: string) {
  await page.goto(`/it/${slug}/`)
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles(file)
  if (format) await page.locator('label.choice', { hasText: format }).click()
  await page.getByRole('button', { name: action, exact: true }).click()
  const done = page.getByRole('heading', { name: 'Fatto' })
  const confirm = page.getByRole('button', { name: 'Scarica e continua' })
  await expect(done.or(confirm)).toBeVisible({ timeout: 60_000 })
  if (await confirm.isVisible()) await confirm.click()
  await expect(done).toBeVisible({ timeout: 60_000 })
}

for (const { id, category, accept, text } of tools) {
  test(`${id}: nessun invio e nessuna violazione`, async ({ context, page, baseURL }) => {
    const problems = await watch(context, page, baseURL!)
    await run(page, text.it.slug, text.it.action, accept.includes('.pdf') ? 'tests/fixtures/pagina.pdf' : accept.includes('.mp4') ? samples.video! : category === 'audio' || accept.includes('.png') ? samples[category]! : 'tests/fixtures/rosso.heic')
    expect(problems).toEqual([])
  })
}
for (const format of ['WebP', 'AVIF']) {
  test(`HEIC in ${format}: i motori rispettano la CSP`, async ({ context, page, baseURL }) => {
    const problems = await watch(context, page, baseURL!)
    await run(page, 'converti-immagine', 'Converti', 'tests/fixtures/rosso.heic', format)
    expect(problems).toEqual([])
  })
}

test('WAV in FLAC: il codificatore rispetta la CSP', async ({ context, page, baseURL }) => {
  const problems = await watch(context, page, baseURL!)
  await run(page, 'converti-audio', 'Converti', 'tests/fixtures/tono.wav', 'FLAC')
  expect(problems).toEqual([])
})

test('la CSP blocca davvero altri siti, nella pagina e nel worker', async ({ page, request }) => {
  await page.goto('/it/')
  expect(await page.evaluate(() => fetch('https://example.com').then(() => 'passa', () => 'bloccata'))).toBe('bloccata')
  const blocked = await page.evaluate(() => new Promise<string>((resolve) => {
    addEventListener('securitypolicyviolation', (e) => resolve(e.effectiveDirective))
    new Image().src = 'https://example.com/x.png'
  }))
  expect(blocked).toBe('img-src')

  const script = await page.evaluate(() => document.querySelector<HTMLLinkElement>('link[rel=modulepreload]')!.href)
  expect((await request.get(script)).headers()['content-security-policy']).toContain("connect-src 'self' blob:")
  const headers = (await request.get('/it/')).headers()
  expect(headers['content-security-policy']).toBe("frame-ancestors 'none'")
  expect(headers['cross-origin-embedder-policy']).toBe('require-corp')
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true)
})

for (const path of ['/it/privacy/', '/en/privacy/', '/it/licenze/', '/en/licenses/']) {
  test(`${path}: accessibile e senza errori, anche a 320 px`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 320, height: 700 })
    await page.goto(path)
    await page.waitForSelector('html[data-ready]')
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    expect(errors).toEqual([])
  })
}

test('i testi delle licenze comprendono i codec compilati', async ({ request }) => {
  const text = await (await request.get('/licenses.txt')).text()
  for (const owner of ['Copyright (c) 2010, Google Inc.', 'Joshua Holmer', 'Joe Drago', 'Alliance for Open Media']) expect(text).toContain(owner)
})

test('un indirizzo sbagliato risponde 404 con la pagina giusta', async ({ page }) => {
  expect((await page.goto('/it/non-esiste'))!.status()).toBe(404)
  await expect(page.getByRole('heading', { name: 'Questa pagina non esiste' })).toBeVisible()
})
