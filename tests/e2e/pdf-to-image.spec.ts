import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { PDFDocument, StandardFonts } from 'pdf-lib'

const open = async (page: Page) => {
  await page.goto('/it/pdf-in-jpg')
  await page.waitForSelector('html[data-ready]')
}
const choose = (page: Page, buffer: Buffer) =>
  page.locator('input[type=file]').setInputFiles({ name: 'doc.pdf', mimeType: 'application/pdf', buffer })
const run = (page: Page) => page.getByRole('button', { name: 'Crea immagini' }).click()

async function threePages() {
  const doc = await PDFDocument.create()
  // Helvetica non incorporata: la pagina deve usare il font del dispositivo
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (const n of [1, 2, 3]) doc.addPage([200, 100]).drawText(`Pagina ${n}`, { x: 10, y: 40, size: 30, font })
  return Buffer.from(await doc.save())
}

test('solo le pagine scelte, con il testo, in JPG e ZIP; accessibile a 320 px', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 700 })
  await open(page)
  await choose(page, await threePages())
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByLabel('Pagine').fill('2-3')
  await run(page)
  await expect(page.getByRole('link', { name: 'Scarica tutti (ZIP)' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Scarica doc-1.jpg' })).toHaveCount(0)
  const href = await page.getByRole('link', { name: 'Scarica doc-2.jpg' }).getAttribute('href')
  const image = await page.evaluate(async (url) => {
    const bmp = await createImageBitmap(await (await fetch(url!)).blob())
    const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d')!
    ctx.drawImage(bmp, 0, 0)
    const dark = ctx.getImageData(0, 0, bmp.width, bmp.height).data.filter((v, i) => i % 4 === 0 && v < 100).length
    return { size: [bmp.width, bmp.height], dark }
  }, href)
  expect(image.size).toEqual([417, 208])
  expect(image.dark).toBeGreaterThan(200)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('pagine sbagliate e PDF con password: messaggi specifici', async ({ page }) => {
  await open(page)
  await choose(page, await threePages())
  await page.getByLabel('Pagine').fill('7')
  await run(page)
  await expect(page.getByRole('alert')).toContainText('pagine')
  await page.getByRole('button', { name: 'Togli tutto' }).click()
  // chiavi a caso: nessuna password vuota le apre
  const key = '<' + 'ab'.repeat(32) + '>'
  await choose(page, Buffer.from(
    '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\n' +
    `3 0 obj<</Filter/Standard/V 1/R 2/P -4/O${key}/U${key}>>endobj\n` +
    `trailer<</Root 1 0 R/Encrypt 3 0 R/ID[${key}${key}]>>\n%%EOF`,
  ))
  await run(page)
  await expect(page.getByRole('alert')).toContainText('password')
})
