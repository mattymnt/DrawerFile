import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'

const open = async (page: Page) => {
  await page.goto('/it/jpg-in-pdf')
  await page.waitForSelector('html[data-ready]')
}
async function create(page: Page) {
  await page.getByRole('button', { name: 'Crea PDF', exact: true }).click()
  const wait = page.waitForEvent('download')
  await page.getByRole('link', { name: /^Scarica/ }).click()
  const d = await wait
  const bytes = await readFile((await d.path())!)
  const doc = await PDFDocument.load(bytes)
  return { name: d.suggestedFilename(), bytes, pages: doc.getPages().map((p) => [Math.round(p.getWidth()), Math.round(p.getHeight())]) }
}

test('several images in one PDF, in the order chosen from the keyboard', async ({ page }) => {
  await open(page)
  await page.locator('input[type=file]').setInputFiles(['tests/fixtures/trasparente.png', 'tests/fixtures/ruotata.jpg'])
  await page.locator('label.choice', { hasText: 'Come l’immagine' }).click()
  await page.locator('label.choice', { hasText: 'Nessuno' }).click()
  const up = page.getByRole('button', { name: 'Sposta su: ruotata.jpg' })
  await up.press('Enter')
  await expect(up).toBeFocused()
  await expect(page.getByRole('listitem').first()).toContainText('ruotata.jpg')
  const pdf = await create(page)
  expect(pdf.name).toBe('ruotata.pdf')
  expect(pdf.pages).toHaveLength(2)
  // the JPG has EXIF orientation: the page has the upright photo's size, and no EXIF
  const b64 = (await readFile('tests/fixtures/ruotata.jpg')).toString('base64')
  const upright = await page.evaluate(async (s) => {
    const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]))
    return [Math.round(bmp.width * 0.75), Math.round(bmp.height * 0.75)]
  }, b64)
  expect(pdf.pages[0]).toEqual(upright)
  expect(pdf.bytes.includes('Exif')).toBe(false)
})

test('A4 by default, a broken file is skipped; accessible at 320 px', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 700 })
  await open(page)
  await page.locator('input[type=file]').setInputFiles(['tests/fixtures/finta.png', 'tests/fixtures/rosso.heic'])
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const pdf = await create(page)
  expect(pdf.name).toBe('rosso.pdf')
  expect(pdf.pages).toHaveLength(1)
  expect([...pdf.pages[0]].sort()).toEqual([595, 842])
  await expect(page.getByRole('alert')).toContainText('finta.png')
})
