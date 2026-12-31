// Writes the PDFs in tests/fixtures/pdf (committed: run only to change them). Needs Edge.
// cmyk.jpg and alpha.png in the same folder were made with Pillow.
import { init } from '@embedpdf/pdfium'
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { degrees, PDFDocument } from 'pdf-lib'

const out = (name: string) => new URL(`../tests/fixtures/pdf/${name}`, import.meta.url)
// a copy: pdf-lib ignores the offset of Node's pooled buffers
const read = (name: string) => new Uint8Array(readFileSync(out(name)))

async function browserPdf() {
  const browser = await chromium.launch({ channel: 'msedge' })
  const page = await browser.newPage()
  const photo = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 3000, height: 2000 })
    const c = canvas.getContext('2d')!
    const sky = c.createLinearGradient(0, 0, 3000, 2000)
    for (const [i, color] of ['#1d4e89', '#f79256', '#fbd1a2', '#00b2ca'].entries()) sky.addColorStop(i / 3, color)
    c.fillStyle = sky
    c.fillRect(0, 0, 3000, 2000)
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = `hsl(${(i * 47) % 360} 70% 50% / 0.5)`
      c.fillRect((i * 733) % 3000, (i * 389) % 2000, 20 + (i % 40), 20 + (i % 30))
    }
    return canvas.toDataURL('image/jpeg', 0.92)
  })
  writeFileSync(out('photo.jpg'), Buffer.from(photo.split(',')[1], 'base64'))
  await page.setContent(`<meta charset="utf-8"><body style="font-family: Arial">
    <h1>Fattura 4821</h1><p>Il sottoscritto dichiara di aver ricevuto la merce.</p>
    <p>Perché la città è così: più lunedì, meno caffè.</p><img src="${photo}" style="width: 500px">`)
  await page.pdf({ path: fileURLToPath(out('browser.pdf')), format: 'A4' })
  await browser.close()
}

async function pdfLib() {
  const rotated = await PDFDocument.load(read('browser.pdf'))
  rotated.getPage(0).setRotation(degrees(90))
  writeFileSync(out('rotated.pdf'), await rotated.save())

  const form = await PDFDocument.create()
  const page = form.addPage([595, 842])
  const fields = form.getForm()
  fields.createTextField('nome').addToPage(page, { x: 50, y: 750, width: 200, height: 24 })
  fields.createCheckBox('ok').addToPage(page, { x: 50, y: 700, width: 20, height: 20 })
  const city = fields.createDropdown('citta')
  city.addOptions(['Roma', 'Milano', 'Napoli'])
  city.addToPage(page, { x: 50, y: 650, width: 200, height: 24 })
  writeFileSync(out('form.pdf'), await form.save())

  // one photo, one PNG with transparency, one CMYK JPG, the photo again on the second page
  const images = await PDFDocument.create()
  const photo = await images.embedJpg(read('photo.jpg'))
  const alpha = await images.embedPng(read('alpha.png'))
  const cmyk = await images.embedJpg(read('cmyk.jpg'))
  const first = images.addPage([595, 842])
  first.drawImage(photo, { x: 50, y: 550, width: 375, height: 250 })
  first.drawImage(alpha, { x: 50, y: 300, width: 200, height: 200 })
  first.drawImage(cmyk, { x: 300, y: 320, width: 240, height: 180 })
  images.addPage([595, 842]).drawImage(photo, { x: 50, y: 400, width: 375, height: 250 })
  writeFileSync(out('images.pdf'), await images.save())
}

/** No password to open, but changes forbidden. pdf-lib can't encrypt. */
async function ownerOnly() {
  const wasm = readFileSync(createRequire(import.meta.url).resolve('@embedpdf/pdfium/pdfium.wasm'))
  const e = await init({ wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) as ArrayBuffer })
  e.PDFiumExt_Init()
  const bytes = read('browser.pdf')
  const at = e.pdfium.wasmExports.malloc(bytes.length)
  e.pdfium.HEAPU8.set(bytes, at)
  const doc = e.FPDF_LoadMemDocument(at, bytes.length, '')
  if (!e.EPDF_SetEncryption(doc, '', 'owner', 4)) throw new Error('not encrypted')
  const writer = e.PDFiumExt_OpenFileWriter()
  e.PDFiumExt_SaveAsCopy(doc, writer)
  const size = e.PDFiumExt_GetFileWriterSize(writer)
  const to = e.pdfium.wasmExports.malloc(size)
  e.PDFiumExt_GetFileWriterData(writer, to, size)
  writeFileSync(out('owner-only.pdf'), e.pdfium.HEAPU8.slice(to, to + size))
}

await browserPdf()
await pdfLib()
await ownerOnly()
