import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { crc32 } from 'node:zlib'

const secret = 'GPS-SEGRETO'
const noise = async (page: Page, type: string) =>
  Buffer.from(
    await page.evaluate(async (type) => {
      const c = new OffscreenCanvas(200, 120)
      const ctx = c.getContext('2d')!
      for (let x = 0; x < 200; x += 2)
        for (let y = 0; y < 120; y += 2) {
          ctx.fillStyle = `hsl(${(x * 7 + y * 13) % 360} 80% ${(x * y) % 90}%)`
          ctx.fillRect(x, y, 2, 2)
        }
      const blob = await c.convertToBlob({ type, quality: 1 })
      return Array.from(new Uint8Array(await blob.arrayBuffer()))
    }, type),
  )
// minimal EXIF block (TIFF with no entries) followed by a recognizable text
const exif = Buffer.concat([Buffer.from('II*\0\x08\0\0\0\0\0\0\0\0\0', 'latin1'), Buffer.from(secret)])
function jpgWithExif(jpg: Buffer) {
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), exif])
  const head = Buffer.from([0xff, 0xe1, 0, 0])
  head.writeUInt16BE(body.length + 2, 2)
  return Buffer.concat([jpg.subarray(0, 2), head, body, jpg.subarray(2)])
}
function pngWithExif(png: Buffer) {
  const body = Buffer.concat([Buffer.from('eXIf'), exif])
  const chunk = Buffer.alloc(body.length + 8)
  chunk.writeUInt32BE(exif.length, 0)
  body.copy(chunk, 4)
  chunk.writeUInt32BE(crc32(body), body.length + 4)
  return Buffer.concat([png.subarray(0, 33), chunk, png.subarray(33)]) // after IHDR
}
async function run(page: Page, slug: string, action: string, name: string, buffer: Buffer, format?: string) {
  await page.goto(`/it/${slug}`)
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles({ name, mimeType: 'application/octet-stream', buffer })
  if (format) await page.locator('label.choice', { hasText: format }).click()
  await page.getByRole('button', { name: action, exact: true }).click()
  const wait = page.waitForEvent('download')
  await page.getByRole('link', { name: /^Scarica/ }).first().click()
  return readFile((await (await wait).path())!)
}
const source = async (page: Page, type: 'jpeg' | 'png') => {
  await page.goto('/it/')
  const image = await noise(page, `image/${type}`)
  const file = type === 'jpeg' ? jpgWithExif(image) : pngWithExif(image)
  expect(file.includes(secret)).toBe(true)
  return file
}

for (const format of ['JPG', 'PNG', 'WebP', 'AVIF']) {
  test(`Convert to ${format}: EXIF and GPS don't get through`, async ({ page }) => {
    const out = await run(page, 'converti-immagine', 'Converti', 'foto.jpg', await source(page, 'jpeg'), format)
    expect(out.includes(secret)).toBe(false)
  })
}
test('Compress a JPG: EXIF and GPS do not get through', async ({ page }) => {
  const out = await run(page, 'comprimi-immagine', 'Comprimi', 'foto.jpg', await source(page, 'jpeg'))
  expect(out.includes(secret)).toBe(false)
})
// the Compress FAQ says so: if this changes, rewrite it
test('Compress a PNG: metadata stays', async ({ page }) => {
  const out = await run(page, 'comprimi-immagine', 'Comprimi', 'foto.png', await source(page, 'png'))
  expect(out.includes(secret)).toBe(true)
})
