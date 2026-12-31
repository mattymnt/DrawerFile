import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

/** PNG con una sfumatura orizzontale; con `half` la metà destra è trasparente */
const gradient = async (page: Page, width: number, height: number, half = false) =>
  Buffer.from(
    await page.evaluate(async ([w, h, half]) => {
      const c = new OffscreenCanvas(w, h)
      const ctx = c.getContext('2d')!
      const g = ctx.createLinearGradient(0, 0, w, 0)
      g.addColorStop(0, '#204060')
      g.addColorStop(1, '#c0a080')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      if (half) ctx.clearRect(w / 2, 0, w / 2, h)
      return Array.from(new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()))
    }, [width, height, half ? 1 : 0] as const),
  )

async function start(page: Page, width: number, height: number, scale: '2x' | '4x', half = false) {
  await page.goto('/it/ingrandisci-immagine/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles({ name: 'sfumatura.png', mimeType: 'image/png', buffer: await gradient(page, width, height, half) })
  await page.locator('label.choice', { hasText: scale }).click()
  await page.getByRole('button', { name: 'Ingrandisci', exact: true }).click()
  await page.getByRole('button', { name: 'Scarica e continua' }).click()
}

async function result(page: Page, seam = Infinity) {
  await expect(page.getByRole('heading', { name: 'Fatto' })).toBeVisible({ timeout: 90_000 })
  const wait = page.waitForEvent('download')
  await page.getByRole('link', { name: /^Scarica/ }).click()
  const download = await wait
  return page.evaluate(async ([b64, seam]) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]))
    const { width: w, height: h } = bitmap
    const ctx = new OffscreenCanvas(w, h).getContext('2d')!
    ctx.drawImage(bitmap, 0, 0)
    const row = ctx.getImageData(0, Math.floor(h / 2), w, 1).data
    // solo sulle giunture: altrove il modello accentua già da sé i gradini della sfumatura
    let jump = 0
    for (let x = seam; x < w; x += seam) for (let c = 0; c < 3; c++) jump = Math.max(jump, Math.abs(row[x * 4 + c] - row[x * 4 - 4 + c]))
    const alpha = (x: number) => row[x * 4 + 3]
    return { w, h, jump, left: alpha(Math.floor(w / 4)), right: alpha(Math.floor((w * 3) / 4)) }
  }, [(await readFile((await download.path())!)).toString('base64'), seam] as const)
}

for (const scale of ['2x', '4x'] as const) {
  test(`${scale}: misure esatte e nessuna giuntura tra i riquadri`, async ({ page }) => {
    await start(page, 500, 300, scale)
    const r = await result(page, 232 * parseInt(scale)) // parte utile di un riquadro, ingrandita
    expect([r.w, r.h]).toEqual([500 * parseInt(scale), 300 * parseInt(scale)])
    expect(r.jump).toBeLessThanOrEqual(3)
  })
}

test('la trasparenza resta', async ({ page }) => {
  await start(page, 80, 60, '4x', true)
  const r = await result(page)
  expect([r.w, r.h, r.left, r.right]).toEqual([320, 240, 255, 0])
})

test('oltre 100 megapixel si ferma prima di calcolare', async ({ page }) => {
  test.slow() // creare e passare 9 megapixel è lento con gli altri test in parallelo
  await start(page, 3000, 3000, '4x')
  await expect(page.getByRole('alert')).toContainText('100 megapixel')
})

test('opzioni accessibili anche a 320 px', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/it/ingrandisci-immagine/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/rosso.heic')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
