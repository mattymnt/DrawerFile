import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { spawn, type ChildProcess } from 'node:child_process'
import { cp, readFile, rm, writeFile } from 'node:fs/promises'

// Each test has its own copy of the site and its own server, so it can really be shut down or updated.
let server: ChildProcess
let dir: string
let url: string
test.beforeEach(async ({}, info) => {
  dir = `offline-${info.parallelIndex}`
  const port = 4200 + info.parallelIndex
  url = `http://127.0.0.1:${port}`
  await cp('build/client', `build/${dir}`, { recursive: true })
  server = spawn(process.execPath, ['scripts/serve.mjs', dir, String(port)])
  await expect.poll(() => fetch(url).then((r) => r.status, () => 0)).toBe(200)
})
const stop = async () => {
  if (server.exitCode !== null || server.signalCode) return
  const closed = new Promise((resolve) => server.once('exit', resolve))
  server.kill()
  await closed
}
test.afterEach(async () => {
  await stop()
  await rm(`build/${dir}`, { recursive: true, force: true })
})

const controlled = (page: Page) => page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
async function convert(page: Page, format: string) {
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/rosso.heic')
  await page.locator('label.choice', { hasText: format }).click()
  await page.getByRole('button', { name: 'Converti', exact: true }).click()
}

test('offline: the home page opens and an already used tool works', async ({ page }) => {
  await page.goto(`${url}/it/`)
  await controlled(page)
  await page.goto(`${url}/it/converti-immagine/`)
  await convert(page, 'WebP')
  await expect(page.getByRole('heading', { name: 'Fatto' })).toBeVisible()
  await stop()

  await page.goto(`${url}/it/?da=preferiti`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Butta dentro un file')
  await page.getByRole('link', { name: /Converti immagine/ }).click()
  await expect(page).toHaveURL(/converti-immagine/) // otherwise the file may land on the home page that is going away
  await convert(page, 'WebP')
  await expect(page.getByRole('heading', { name: 'Fatto' })).toBeVisible()

  // direct address without trailing slash, and an engine never used: understandable error, file stays
  await page.goto(`${url}/it/converti-immagine`)
  await convert(page, 'AVIF')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByText('rosso.heic')).toBeVisible()
})

test('a new version waits for the user to press Update', async ({ page }) => {
  await page.goto(`${url}/it/converti-immagine/`)
  await controlled(page)
  await convert(page, 'JPG')
  await expect(page.getByRole('heading', { name: 'Fatto' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Aggiorna' })).toHaveCount(0)

  const sw = `build/${dir}/sw.js`
  await writeFile(sw, (await readFile(sw, 'utf8')).replace(/"version":"\w+"/, '"version":"nuova"'))
  await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
  await expect(page.getByRole('button', { name: 'Aggiorna' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fatto' })).toBeVisible() // the work is still there

  await page.setViewportSize({ width: 320, height: 700 })
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Aggiorna' }).click()])
  await page.waitForSelector('html[data-ready]')
  await expect(page.getByRole('button', { name: 'Aggiorna' })).toHaveCount(0)
  expect(await page.evaluate(async () => (await caches.keys()).includes('shell-nuova'))).toBe(true)
})
