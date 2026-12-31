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

/** Two pages that inherit size and fonts from a node in the middle of the page tree. */
async function nested() {
  const { PDFName, StandardFonts } = await import('pdf-lib')
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const pages = [1, 2].map((n) => {
    const page = doc.addPage([300, 400])
    page.drawText(`pagina ${n}`, { x: 40, y: 200, font })
    return page
  })
  const root = doc.catalog.Pages()
  const rootRef = doc.catalog.get(PDFName.of('Pages'))!
  const node = doc.context.obj({ Type: 'Pages', Parent: rootRef, Kids: pages.map((p) => p.ref), Count: 2, MediaBox: [0, 0, 300, 400], Resources: pages[0].node.Resources()! })
  const nodeRef = doc.context.register(node)
  for (const page of pages) {
    page.node.set(PDFName.of('Parent'), nodeRef)
    page.node.delete(PDFName.of('MediaBox'))
    page.node.delete(PDFName.of('Resources'))
  }
  root.set(PDFName.of('Kids'), doc.context.obj([nodeRef]))
  return Buffer.from(await doc.save({ updateFieldAppearances: false }))
}

test('reordering keeps what pages inherit from the page tree', async ({ page }) => {
  await page.goto('/it/ordina-ruota-pagine-pdf/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles({ name: 'albero.pdf', mimeType: 'application/pdf', buffer: await nested() })
  await page.getByRole('button', { name: 'Pagina 2: sposta prima' }).click()
  await page.getByRole('button', { name: 'Crea il PDF' }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: /^Scarica / }).click()])
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const doc = await getDocument({ data: new Uint8Array(readFileSync(await download.path())) }).promise
  for (const [n, text] of ['pagina 2', 'pagina 1'].entries()) {
    const found = await doc.getPage(n + 1)
    expect(found.view).toEqual([0, 0, 300, 400])
    const content = await found.getTextContent()
    expect(content.items.map((i) => ('str' in i ? i.str : '')).join('')).toBe(text)
    expect((await found.getOperatorList()).fnArray.length).toBeGreaterThan(0)
    expect(Object.values(content.styles)[0].fontFamily).toBeTruthy()
  }
})
