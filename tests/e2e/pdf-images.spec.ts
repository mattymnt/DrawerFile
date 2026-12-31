import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

async function extract(page: Page, file: string) {
  await page.goto('/it/estrai-immagini-pdf/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles(file)
  await page.getByRole('button', { name: 'Estrai le immagini' }).click()
}

test('every image once: the JPG untouched, the transparent one still transparent', async ({ page }) => {
  await extract(page, 'tests/fixtures/pdf/images.pdf')
  const links = page.getByRole('link', { name: /^Scarica images-/ })
  await expect(links).toHaveCount(3) // the photo is on two pages
  const files: Record<string, Buffer> = {}
  for (const link of await links.all()) {
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()])
    files[download.suggestedFilename()] = readFileSync(await download.path())
  }
  const all = Object.entries(files)
  expect(all.map(([name]) => name).sort()).toEqual(['images-1.jpg', 'images-2.png', 'images-3.jpg'])
  expect(files['images-1.jpg'].equals(readFileSync('tests/fixtures/pdf/photo.jpg'))).toBe(true)
  const { createCanvas, loadImage } = await import('@napi-rs/canvas')
  const png = await loadImage(files['images-2.png'])
  expect([png.width, png.height]).toEqual([240, 240]) // its own pixels, not the size on the page
  const canvas = createCanvas(240, 240)
  canvas.getContext('2d').drawImage(png, 0, 0)
  expect(canvas.getContext('2d').getImageData(5, 5, 1, 1).data[3]).toBe(0)
  expect([...canvas.getContext('2d').getImageData(120, 120, 1, 1).data]).toEqual([30, 140, 60, 255])
})

test('a PDF without images says so', async ({ page }) => {
  await extract(page, 'tests/fixtures/pagina.pdf')
  await expect(page.getByRole('alert')).toContainText('In questo PDF non ci sono immagini')
})
