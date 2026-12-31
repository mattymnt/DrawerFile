import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'

async function pdfOf(pages: number) {
  const doc = await PDFDocument.create()
  for (let n = 1; n <= pages; n++) doc.addPage([300, 400]).drawText(`pagina ${n}`, { x: 40, y: 200 })
  return { name: 'pagine.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) }
}
async function open(page: Page, pages: number) {
  await page.goto('/it/ordina-ruota-pagine-pdf/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles(await pdfOf(pages))
}

test('move, rotate and delete pages from the keyboard', async ({ page }) => {
  await open(page, 3)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Pagina 3: sposta prima').press('Enter')
  await expect(button('Pagina 3: sposta prima')).toBeFocused()
  await page.keyboard.press('Enter')
  await button('Pagina 3: ruota').press('Enter')
  await button('Pagina 2: elimina').press('Enter')
  // page 2 was last: focus goes to the one before it
  await expect(button('Pagina 1: elimina')).toBeFocused()
  await button('Crea il PDF').press('Enter')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: /^Scarica / }).press('Enter')])
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const doc = await getDocument({ data: new Uint8Array(readFileSync(await download.path())) }).promise
  expect(doc.numPages).toBe(2)
  const seen = []
  for (let n = 1; n <= 2; n++) {
    const content = await (await doc.getPage(n)).getTextContent()
    seen.push([content.items.map((i) => ('str' in i ? i.str : '')).join(''), (await doc.getPage(n)).rotate])
  }
  expect(seen).toEqual([['pagina 3', 90], ['pagina 1', 0]])
})

test('200 pages open quickly and the worker ends with the file', async ({ page }) => {
  await page.goto('/it/ordina-ruota-pagine-pdf/')
  await page.waitForSelector('html[data-ready]')
  const file = await pdfOf(200)
  const worker = page.waitForEvent('worker')
  const start = Date.now()
  await page.locator('input[type=file]').setInputFiles(file)
  await expect(page.getByRole('button', { name: 'Pagina 200: ruota' })).toBeAttached()
  expect(Date.now() - start).toBeLessThan(3000)
  const closed = (await worker).waitForEvent('close')
  await page.getByRole('button', { name: 'Togli tutto' }).click()
  await closed
})
