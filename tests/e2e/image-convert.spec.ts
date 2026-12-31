import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const fx = (n: string) => `tests/fixtures/${n}`
const open = async (page: Page) => {
  await page.goto('/it/converti-immagine')
  await page.waitForSelector('html[data-ready]')
}
async function convert(page: Page, file: string | string[], format = 'JPG') {
  await open(page)
  await page.locator('input[type=file]').setInputFiles([file].flat().map(fx))
  await page.locator('label.choice', { hasText: format }).click()
  await expect(page.getByRole('radio', { name: format })).toBeChecked()
  await page.getByRole('button', { name: 'Converti', exact: true }).click()
}
async function download(page: Page) {
  const wait = page.waitForEvent('download')
  await page.getByRole('link', { name: /^Scarica/ }).first().click()
  const d = await wait
  return { name: d.suggestedFilename(), bytes: await readFile((await d.path())!) }
}
/** size and color of the top left corner */
const inspect = (page: Page, bytes: Buffer) =>
  page.evaluate(async (b64) => {
    const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]))
    const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d')!
    c.drawImage(bmp, 0, 0)
    return { w: bmp.width, h: bmp.height, corner: [...c.getImageData(0, 0, 1, 1).data] }
  }, bytes.toString('base64'))

const magic: Record<string, (b: Buffer) => boolean> = {
  JPG: (b) => b[0] === 0xff && b[1] === 0xd8,
  PNG: (b) => b.subarray(1, 4).toString() === 'PNG',
  WebP: (b) => b.subarray(8, 12).toString() === 'WEBP',
  AVIF: (b) => b.subarray(4, 12).toString() === 'ftypavif',
}
for (const [format, ok] of Object.entries(magic)) {
  test(`writes a real ${format}`, async ({ page }) => {
    await convert(page, 'trasparente.png', format)
    const { name, bytes } = await download(page)
    expect(name).toBe(`trasparente.${format.toLowerCase()}`)
    expect(ok(bytes)).toBe(true)
  })
}

test('transparency becomes white in JPG', async ({ page }) => {
  await convert(page, 'trasparente.png')
  const r = await inspect(page, (await download(page)).bytes)
  for (const v of r.corner.slice(0, 3)) expect(v).toBeGreaterThan(250)
})

test('a rotated photo comes out upright', async ({ page }) => {
  await convert(page, 'ruotata.jpg', 'PNG')
  expect(await inspect(page, (await download(page)).bytes)).toMatchObject({ w: 48, h: 64 })
})

test('reads HEIC', async ({ page }) => {
  await convert(page, 'rosso.heic')
  expect(await inspect(page, (await download(page)).bytes)).toMatchObject({ w: 64, h: 48 })
})

test('Display P3 HEIC: colors stay those of the photo', async ({ page }) => {
  await convert(page, 'p3.heic', 'PNG')
  const [r, g, b] = (await inspect(page, (await download(page)).bytes)).corner
  // 200,60,60 in P3 is 217,42,52 in sRGB: without conversion it would stay 200
  expect(r).toBeGreaterThan(212)
  expect(g).toBeLessThan(50)
  expect(b).toBeLessThan(58)
})

test('HEIC with two images: the main one comes out', async ({ page }) => {
  await convert(page, 'due.heic', 'PNG')
  expect(await inspect(page, (await download(page)).bytes)).toMatchObject({ w: 32, h: 32 })
})

test('warns that only one frame of an animation is kept', async ({ page }) => {
  await convert(page, 'animata.webp')
  await expect(page.getByText('resta solo il primo fotogramma')).toBeVisible()
})

test('in a batch it goes on and reports the broken file', async ({ page }) => {
  await convert(page, ['finta.png', 'trasparente.png'])
  await expect(page.getByRole('alert')).toContainText('finta.png: Non riesco a leggere')
  expect((await download(page)).name).toBe('trasparente.jpg')
  await expect(page.getByRole('link', { name: /^Scarica/ })).toHaveCount(1)
})

test('if all fail the error stays', async ({ page }) => {
  await convert(page, ['finta.png', 'finta.png'])
  await expect(page.getByRole('alert')).toContainText('finta.png: Non riesco a leggere')
  await expect(page.getByRole('button', { name: 'Converti', exact: true })).toBeFocused()
})

test('if the ZIP fails the single files remain', async ({ page }) => {
  await page.addInitScript(() => { Blob.prototype.arrayBuffer = () => Promise.reject(new RangeError('memory')) })
  await convert(page, ['trasparente.png', 'rosso.heic'])
  await expect(page.getByText('Lo ZIP è troppo grande')).toBeVisible()
  await expect(page.getByRole('link', { name: /^Scarica/ })).toHaveCount(2)
})

test('preview of the loaded file and of the result', async ({ page }) => {
  await convert(page, 'rosso.heic', 'WebP')
  for (const name of ['rosso.heic', 'rosso.webp']) {
    const preview = page.getByRole('img', { name: `Anteprima: ${name}` })
    await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  }
})

test('a broken file explains the problem and keeps its place', async ({ page }) => {
  await convert(page, 'finta.png')
  await expect(page.getByRole('alert')).toContainText('Non riesco a leggere')
  await expect(page.getByText('finta.png')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Converti', exact: true })).toBeEnabled()
})

test('several files also give a ZIP', async ({ page }) => {
  await convert(page, ['trasparente.png', 'rosso.heic'])
  await expect(page.getByRole('link', { name: /Scarica tutti/ })).toBeVisible()
})

test('everything can be done from the keyboard', async ({ page }) => {
  page.on('filechooser', () => {}) // enables interception right away: with waitForEvent alone it sometimes comes after Enter
  await open(page)
  await page.getByRole('button', { name: /Scegli/ }).focus()
  const chooser = page.waitForEvent('filechooser')
  await page.keyboard.press('Enter')
  await (await chooser).setFiles(fx('trasparente.png'))
  await page.getByRole('button', { name: 'Converti', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: /^Scarica/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fatto' })).toBeFocused()
})

for (const theme of ['light', 'dark'] as const) {
  test(`accessible in ${theme} theme, also at 320 px`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 320, height: 700 })
    await convert(page, 'trasparente.png')
    await expect(page.getByRole('heading', { name: 'Fatto' })).toBeVisible()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })
}
