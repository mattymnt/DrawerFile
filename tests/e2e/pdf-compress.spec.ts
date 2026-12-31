import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

async function compress(page: Page, file: string) {
  await page.goto('/it/comprimi-pdf/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles(file)
  await page.getByRole('button', { name: 'Comprimi', exact: true }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: /^Scarica / }).click()])
  return readFileSync(await download.path())
}

/** First-page text and the colors at the given points, rendered by pdf.js (a different engine) in the page. */
async function look(page: Page, bytes: Buffer, points: [number, number][]) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const { createCanvas } = await import('@napi-rs/canvas')
  const doc = await getDocument({ data: new Uint8Array(bytes) }).promise
  const first = await doc.getPage(1)
  const text = (await first.getTextContent()).items.map((item) => ('str' in item ? item.str : '')).join('')
  const viewport = first.getViewport({ scale: 1 })
  const canvas = createCanvas(viewport.width, viewport.height)
  await first.render({ canvas: canvas as any, viewport }).promise
  // the average of a small square: single pixels of a detailed photo change with any resampling
  const colors = points.map(([x, y]) => {
    const { data } = canvas.getContext('2d').getImageData(x - 6, y - 6, 13, 13)
    return [0, 1, 2].map((c) => Math.round(data.reduce((sum, v, i) => (i % 4 === c ? sum + v : sum), 0) / (13 * 13)))
  })
  return { text, colors }
}

test('a PDF with a large photo gets much lighter and keeps its text', async ({ page }) => {
  const out = await compress(page, 'tests/fixtures/pdf/browser.pdf')
  expect(out.length).toBeLessThan(300_000)
  const before = await look(page, readFileSync('tests/fixtures/pdf/browser.pdf'), [])
  expect((await look(page, out, [])).text).toBe(before.text)
})

test('colors stay the same: photo, transparency and CMYK', async ({ page }) => {
  const original = readFileSync('tests/fixtures/pdf/images.pdf')
  const out = await compress(page, 'tests/fixtures/pdf/images.pdf')
  expect(out.length).toBeLessThan(original.length / 2)
  // the photo on two pages is still stored once: photo, transparent picture and its mask, CMYK
  expect(out.toString('latin1').match(/\/Subtype\s*\/Image/g)).toHaveLength(4)
  // from the top left, as displayed: centers of the photo, of the transparent circle, a transparent corner, CMYK
  const points: [number, number][] = [[237, 167], [150, 442], [55, 347], [370, 390], [470, 460]]
  const [a, b] = [(await look(page, original, points)).colors, (await look(page, out, points)).colors]
  b.forEach((color, i) => color.forEach((v, c) => expect(Math.abs(v - a[i][c]), `point ${i} channel ${c}: ${a[i]} → ${color}`).toBeLessThanOrEqual(12)))
})

test('a PDF with nothing to shrink is given back unchanged', async ({ page }) => {
  const out = await compress(page, 'tests/fixtures/pagina.pdf')
  expect(out.equals(readFileSync('tests/fixtures/pagina.pdf'))).toBe(true)
  await expect(page.getByText('Non c’è quasi niente da ridurre: resta l’originale')).toBeVisible()
})
