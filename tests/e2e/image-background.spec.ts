import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

/** 600×400: light background and a dark subject in the middle */
const photo = async (page: Page) =>
  Buffer.from(
    await page.evaluate(async () => {
      const c = new OffscreenCanvas(600, 400)
      const ctx = c.getContext('2d')!
      ctx.fillStyle = '#e8eef2'
      ctx.fillRect(0, 0, 600, 400)
      ctx.fillStyle = '#8a2b12'
      ctx.beginPath()
      ctx.arc(300, 200, 120, 0, 7)
      ctx.fill()
      return Array.from(new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()))
    }),
  )

async function remove(page: Page, color?: string) {
  await page.goto('/it/rimuovi-sfondo/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles({ name: 'palla.png', mimeType: 'image/png', buffer: await photo(page) })
  if (color) {
    await page.locator('label.choice', { hasText: 'Colore' }).click()
    await page.getByLabel('Scegli il colore').fill(color)
  }
  await page.getByRole('button', { name: 'Rimuovi sfondo', exact: true }).click()
  // the first time it asks before downloading engine and model
  await expect(page.getByText(/Da scaricare: 19/)).toBeVisible()
  await page.getByRole('button', { name: 'Scarica e continua' }).click()
  await expect(page.getByRole('heading', { name: 'Fatto' })).toBeVisible({ timeout: 60_000 })
  const wait = page.waitForEvent('download')
  await page.getByRole('link', { name: /^Scarica/ }).click()
  const download = await wait
  return page.evaluate(async (b64) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]))
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!
    ctx.drawImage(bitmap, 0, 0)
    const at = (x: number, y: number) => [...ctx.getImageData(x, y, 1, 1).data]
    return { w: bitmap.width, h: bitmap.height, corner: at(2, 2), center: at(300, 200) }
  }, (await readFile((await download.path())!)).toString('base64'))
}

test('transparent background: same size, empty corners, whole subject', async ({ page }) => {
  const r = await remove(page)
  expect([r.w, r.h]).toEqual([600, 400])
  expect(r.corner[3]).toBeLessThan(10)
  expect(r.center[3]).toBeGreaterThan(245)
  // the second time it is already saved: no confirmation
  await page.getByRole('button', { name: 'Cambia opzioni' }).click()
  await page.getByRole('button', { name: 'Rimuovi sfondo', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Fatto' })).toBeVisible({ timeout: 60_000 })
})

test('solid color in place of the background', async ({ page }) => {
  const r = await remove(page, '#0000ff')
  expect(r.corner).toEqual([0, 0, 255, 255])
  expect(r.center[0]).toBeGreaterThan(100)
})

test('accessible options also at 320 px', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/it/rimuovi-sfondo/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/rosso.heic')
  await page.locator('label.choice', { hasText: 'Colore' }).click()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
