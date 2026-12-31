import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const open = async (page: Page) => {
  await page.goto('/it/ritaglia-immagine')
  await page.waitForSelector('html[data-ready]')
}
/** 300×100: three vertical stripes, red, green and blue */
const choose = async (page: Page) => {
  const bytes = await page.evaluate(async () => {
    const c = new OffscreenCanvas(300, 100)
    const ctx = c.getContext('2d')!
    for (const [i, color] of ['#f00', '#0f0', '#00f'].entries()) {
      ctx.fillStyle = color
      ctx.fillRect(i * 100, 0, 100, 100)
    }
    return Array.from(new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()))
  })
  await page.locator('input[type=file]').setInputFiles({ name: 'fasce.png', mimeType: 'image/png', buffer: Buffer.from(bytes) })
  await expect(page.getByTestId('crop-box')).toBeVisible()
}
async function result(page: Page) {
  await page.getByRole('button', { name: 'Ritaglia', exact: true }).click()
  const wait = page.waitForEvent('download')
  await page.getByRole('link', { name: /^Scarica/ }).click()
  const d = await wait
  return page.evaluate(async (b64) => {
    const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]))
    const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d')!
    c.drawImage(bmp, 0, 0)
    const at = (x: number, y: number) => [...c.getImageData(x, y, 1, 1).data.slice(0, 3)]
    return { w: bmp.width, h: bmp.height, first: at(0, 0), last: at(bmp.width - 1, bmp.height - 1) }
  }, (await readFile((await d.path())!)).toString('base64'))
}
const red = [255, 0, 0], green = [0, 255, 0], blue = [0, 0, 255]

test('rotating right brings red to the top', async ({ page }) => {
  await open(page)
  await choose(page)
  await page.getByRole('button', { name: 'Ruota a destra' }).click()
  expect(await result(page)).toEqual({ w: 100, h: 300, first: red, last: blue })
})

test('1:1 crops at the center and the slider moves it from the keyboard', async ({ page }) => {
  await open(page)
  await choose(page)
  await page.locator('label.choice', { hasText: '1:1' }).click()
  await page.getByRole('slider', { name: /^Da sinistra/ }).press('End')
  expect(await result(page)).toMatchObject({ w: 100, h: 100, first: blue, last: blue })
})

test('dragging a corner crops', async ({ page }) => {
  await open(page)
  await choose(page)
  const view = (await page.getByTestId('crop-box').boundingBox())!
  await page.mouse.move(view.x + view.width - 5, view.y + view.height - 5)
  await page.mouse.down()
  await page.mouse.move(view.x + view.width * (2 / 3) - 5, view.y + view.height - 5, { steps: 4 })
  await page.mouse.up()
  const r = await result(page)
  expect(r.w).toBeGreaterThanOrEqual(198)
  expect(r.w).toBeLessThanOrEqual(202)
  expect(r).toMatchObject({ h: 100, first: red, last: green })
})

test('HEIC: preview, rotation and accessibility at 320 px', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 700 })
  await open(page)
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/rosso.heic')
  await expect(page.getByTestId('crop-box')).toBeVisible()
  await page.getByRole('button', { name: 'Ruota a sinistra' }).click()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole('button', { name: 'Ritaglia', exact: true }).click()
  await expect(page.getByRole('link', { name: /rosso\.jpg/ })).toBeVisible()
})
