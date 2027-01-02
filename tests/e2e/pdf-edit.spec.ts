import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'

async function blank(pages = 1) {
  const doc = await PDFDocument.create()
  for (let n = 0; n < pages; n++) doc.addPage([300, 400])
  return { name: 'bianco.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) }
}
async function open(page: Page, file?: Awaited<ReturnType<typeof blank>>) {
  await page.goto('/it/modifica-pdf/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').first().setInputFiles(file ?? (await blank()))
  await expect(page.getByRole('toolbar', { name: 'Strumenti' })).toBeVisible()
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

/** Saves and returns every text with its position from the top left, in points. */
async function save(page: Page) {
  await button(page, 'Salva il PDF').click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: /^Scarica / }).click()])
  const bytes = readFileSync(await download.path())
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const doc = await getDocument({ data: new Uint8Array(bytes) }).promise
  const first = await doc.getPage(1)
  const content = await first.getTextContent()
  const items = content.items.flatMap((i) => ('str' in i && i.str ? [{ str: i.str, x: i.transform[4], y: 400 - i.transform[5], size: i.transform[0] }] : []))
  return { items, bytes }
}
// baseline of a text 20 points high whose top is at y
const baseline = (y: number) => y + 20 * 0.9466

test('add a text with the mouse, drag it, make it bigger and save', async ({ page }) => {
  await open(page)
  const sheet = page.getByTestId('page')
  await expect(sheet).toBeVisible()
  const scale = (await sheet.boundingBox())!.width / 300
  await button(page, 'Testo').click()
  await sheet.click({ position: { x: 50 * scale, y: 100 * scale } })
  await page.getByLabel('Testo da scrivere').fill('Ciao')
  await page.getByLabel('Grandezza').fill('20')
  const object = button(page, 'Testo «Ciao»')
  await object.scrollIntoViewIfNeeded() // the mouse only reaches what is in the window
  const from = (await object.boundingBox())!
  await page.mouse.move(from.x + 5, from.y + 5)
  await page.mouse.down()
  await page.mouse.move(from.x + 5 + 30 * scale, from.y + 5 + 60 * scale, { steps: 4 })
  await page.mouse.up()
  const { items } = await save(page)
  expect(items).toHaveLength(1)
  expect(items[0].str).toBe('Ciao')
  expect(Math.abs(items[0].x - 80)).toBeLessThan(2)
  expect(Math.abs(items[0].y - baseline(160))).toBeLessThan(2)
  expect(items[0].size).toBeCloseTo(20, 1)
})

test('the same from the keyboard: arrows and fields', async ({ page }) => {
  await open(page)
  await button(page, 'Seleziona').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Testo da scrivere')).toBeFocused()
  await page.keyboard.type('Ciao')
  await page.getByLabel('Grandezza').fill('20')
  await page.getByLabel('Da sinistra').fill('50')
  await page.getByLabel('Dall’alto').fill('100')
  const object = button(page, 'Testo «Ciao»')
  await object.focus()
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  const { items } = await save(page)
  expect(Math.abs(items[0].x - 61)).toBeLessThan(1)
  expect(Math.abs(items[0].y - baseline(101))).toBeLessThan(1)
})

test('undo, redo, delete and the list of additions', async ({ page }) => {
  await open(page, await blank(2))
  await button(page, 'Testo').press('Enter')
  await page.keyboard.type('Uno')
  await button(page, 'Pagina successiva').click()
  await page.locator('[data-testid=image-picker]').setInputFiles('tests/fixtures/ruotata.jpg')
  await expect(button(page, 'Immagine')).toHaveCount(2) // the tool and the object
  await page.keyboard.press('Delete')
  await expect(button(page, 'Immagine')).toHaveCount(1)
  await page.keyboard.press('Control+z')
  await expect(button(page, 'Immagine')).toHaveCount(2)
  await button(page, 'Testo «Uno», pagina 1').click()
  await expect(page.getByText('Pagina 1 di 2')).toBeVisible()
  await button(page, 'Elimina: Testo «Uno», pagina 1').click()
  await expect(page.getByRole('list', { name: 'Aggiunte' }).getByRole('listitem')).toHaveCount(1)
})

test('a picture is written into the PDF', async ({ page }) => {
  await open(page)
  await page.locator('[data-testid=image-picker]').setInputFiles('tests/fixtures/ruotata.jpg')
  await page.getByLabel('Larghezza').fill('100')
  const { bytes } = await save(page)
  expect(bytes.toString('latin1')).toContain('/Image')
})

test('leaving with unsaved changes asks first, after saving it does not', async ({ page }) => {
  await open(page)
  await button(page, 'Testo').press('Enter')
  const asked: string[] = []
  page.on('dialog', (d) => { asked.push(d.type()); d.dismiss() })
  await page.getByRole('link', { name: 'English' }).click()
  await expect.poll(() => asked).toEqual(['confirm'])
  await page.evaluate(() => location.reload())
  await expect.poll(() => asked).toEqual(['confirm', 'beforeunload'])
  await button(page, 'Togli tutto').click()
  await expect.poll(() => asked).toHaveLength(3)
  await expect(page.getByRole('toolbar')).toBeVisible()
  await save(page)
  await page.getByRole('link', { name: 'English' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Edit PDF' })).toBeVisible()
  expect(asked).toHaveLength(3)
})

test('letters the font does not have are named and not saved', async ({ page }) => {
  await open(page)
  await button(page, 'Testo').press('Enter')
  await page.keyboard.type('a中')
  await expect(page.getByRole('alert')).toContainText('中')
  await button(page, 'Salva il PDF').click()
  await expect(page.getByRole('alert').last()).toContainText('Alcune lettere')
})

test('a protected PDF says so as soon as it is opened', async ({ page }) => {
  await page.goto('/it/modifica-pdf/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/pdf/owner-only.pdf')
  await expect(page.getByRole('alert')).toContainText('vieta le modifiche')
})

test('at 320 px with an object selected: accessible, and only the page area scrolls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 700 })
  await open(page)
  await button(page, 'Testo').press('Enter')
  await button(page, 'Ingrandisci').click()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

const saved = async (page: Page) => (await save(page)).bytes.toString('latin1')
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Firma' })

test('a typed signature, from the keyboard: transparent, and nothing is stored', async ({ page }) => {
  await open(page)
  await button(page, 'Firma').press('Enter')
  await dialog(page).getByLabel('Nome e cognome').fill('Mario Rossi')
  await dialog(page).getByRole('button', { name: 'Inserisci' }).press('Enter')
  await expect(page.getByTestId('page').getByRole('button', { name: 'Firma' })).toBeFocused()
  expect(await saved(page)).toContain('/SMask')
  const stored = await page.evaluate(async () => {
    const names = []
    for await (const name of (await navigator.storage.getDirectory() as any).keys()) names.push(name)
    return { local: localStorage.length - (localStorage.getItem('theme') ? 1 : 0), databases: (await indexedDB.databases()).length, files: names.filter((n) => n !== 'temp') }
  })
  expect(stored).toEqual({ local: 0, databases: 0, files: [] })
})

test('a drawn signature, and closing the dialog gives focus back', async ({ page }) => {
  await open(page)
  await button(page, 'Firma').click()
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toBeHidden()
  await expect(button(page, 'Firma')).toBeFocused()
  await page.keyboard.press('Enter')
  await dialog(page).locator('label.choice', { hasText: 'Disegna' }).click()
  const pad = (await dialog(page).getByRole('img').boundingBox())!
  await page.mouse.move(pad.x + 20, pad.y + 20)
  await page.mouse.down()
  await page.mouse.move(pad.x + 120, pad.y + 60, { steps: 5 })
  await page.mouse.up()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await dialog(page).getByRole('button', { name: 'Inserisci' }).click()
  expect(await saved(page)).toContain('/SMask')
})

test('a signature from a turned photo is the right way up', async ({ page }) => {
  await open(page)
  await button(page, 'Firma').click()
  await dialog(page).locator('label.choice', { hasText: 'Da immagine' }).click()
  await dialog(page).getByLabel('Immagine della firma').setInputFiles('tests/fixtures/ruotata.jpg')
  // an <img> already follows the EXIF orientation: the box on the page must have the same shape
  const picture = page.getByTestId('page').locator('img')
  const ratio = await picture.evaluate((img: HTMLImageElement) => img.decode().then(() => img.naturalWidth / img.naturalHeight))
  const box = (await picture.boundingBox())!
  expect(box.width / box.height).toBeCloseTo(ratio, 1)
  expect(await saved(page)).toContain('/Image')
})

test('highlighter, pen, rectangle and line dragged on the page', async ({ page }) => {
  await open(page)
  const sheet = page.getByTestId('page')
  await expect(sheet).toBeVisible()
  for (const [i, name] of ['Evidenziatore', 'Penna', 'Rettangolo', 'Linea'].entries()) {
    await button(page, name).click()
    await sheet.scrollIntoViewIfNeeded()
    const at = (await sheet.boundingBox())!
    await page.mouse.move(at.x + 100, at.y + 40 + i * 60)
    await page.mouse.down()
    await page.mouse.move(at.x + 250, at.y + 70 + i * 60, { steps: 5 })
    await page.mouse.up()
    await expect(page.getByRole('list', { name: 'Aggiunte' }).getByRole('listitem')).toHaveCount(i + 1)
  }
  const out = await saved(page)
  expect(out).toContain('/XObject')
})

test('marks from the keyboard are sized with the fields', async ({ page }) => {
  await open(page)
  for (const name of ['Rettangolo', 'Linea', 'Evidenziatore']) {
    await button(page, name).press('Enter')
    await expect(page.getByTestId('page').getByRole('button', { name, exact: true })).toBeFocused()
    await page.getByLabel('Larghezza').fill('80')
  }
  await expect(page.getByRole('list', { name: 'Aggiunte' }).getByRole('listitem')).toHaveCount(3)
})

test('a form is filled in and read back', async ({ page }) => {
  await page.goto('/it/modifica-pdf/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/pdf/form.pdf')
  await page.getByRole('textbox', { name: 'nome' }).fill('Niccolò Ře')
  await page.getByRole('checkbox', { name: 'ok' }).check()
  await page.getByRole('combobox', { name: 'citta' }).selectOption('Roma')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  const read = async (bytes: Buffer) => (await PDFDocument.load(bytes)).getForm()
  const first = await read((await save(page)).bytes)
  expect([first.getTextField('nome').getText(), first.getCheckBox('ok').isChecked(), first.getDropdown('citta').getSelected()]).toEqual(['Niccolò Ře', true, ['Roma']])
  // the values are still there after going back, and can be frozen
  await button(page, 'Cambia opzioni').click()
  await expect(page.getByRole('textbox', { name: 'nome' })).toHaveValue('Niccolò Ře')
  await page.getByLabel('Rendi i campi non più modificabili').check()
  const second = await save(page)
  expect((await read(second.bytes)).getFields()).toEqual([])
  expect(second.items.map((i) => i.str).join(' ')).toContain('Niccolò Ře')
})
