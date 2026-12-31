import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const open = async (page: Page) => {
  await page.goto('/it/comprimi-immagine')
  await page.waitForSelector('html[data-ready]')
}
/** immagine di rumore creata nel browser, così il peso di partenza è noto */
const noise = async (page: Page, type: string, quality: number) =>
  Buffer.from(
    await page.evaluate(async ([type, quality]) => {
      const c = new OffscreenCanvas(200, 120)
      const ctx = c.getContext('2d')!
      for (let x = 0; x < 200; x += 2)
        for (let y = 0; y < 120; y += 2) {
          ctx.fillStyle = `hsl(${(x * 7 + y * 13) % 360} 80% ${(x * y) % 90}%)`
          ctx.fillRect(x, y, 2, 2)
        }
      const blob = await c.convertToBlob({ type: type as string, quality: quality as number })
      return Array.from(new Uint8Array(await blob.arrayBuffer()))
    }, [type, quality]),
  )
async function compress(page: Page, name: string, buffer: Buffer) {
  await page.locator('input[type=file]').setInputFiles({ name, mimeType: 'application/octet-stream', buffer })
  await page.getByRole('button', { name: 'Comprimi', exact: true }).click()
}
async function download(page: Page) {
  const wait = page.waitForEvent('download')
  await page.getByRole('link', { name: /^Scarica/ }).first().click()
  const d = await wait
  return { name: d.suggestedFilename(), bytes: await readFile((await d.path())!) }
}
const size = (page: Page, bytes: Buffer) =>
  page.evaluate(async (b64) => {
    const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]))
    return [bmp.width, bmp.height]
  }, bytes.toString('base64'))

for (const [ext, type, magic] of [['jpg', 'image/jpeg', '\xff\xd8'], ['png', 'image/png', '\x89PNG']]) {
  test(`${ext}: più leggero, stesso formato e dimensioni`, async ({ page }) => {
    await open(page)
    const original = await noise(page, type, 1)
    await compress(page, `rumore.${ext}`, original)
    const { name, bytes } = await download(page)
    expect(name).toBe(`rumore.${ext}`)
    expect(bytes.toString('latin1').startsWith(magic)).toBe(true)
    expect(bytes.length).toBeLessThan(original.length)
    expect(await size(page, bytes)).toEqual([200, 120])
  })
}

for (const [ext, file] of [['webp', 'RIFF'], ['avif', '']]) {
  test(`${ext} resta ${ext}`, async ({ page }) => {
    // il file di partenza lo crea il convertitore, a qualità massima
    await page.goto('/it/converti-immagine')
    await page.waitForSelector('html[data-ready]')
    await page.locator('input[type=file]').setInputFiles({ name: 'r.png', mimeType: 'image/png', buffer: await noise(page, 'image/png', 1) })
    await page.locator('label.choice', { hasText: ext === 'webp' ? 'WebP' : 'AVIF' }).click()
    await page.getByRole('slider').fill('100')
    await page.getByRole('button', { name: 'Converti', exact: true }).click()
    const source = (await download(page)).bytes
    await open(page)
    await compress(page, `r.${ext}`, source)
    const { bytes } = await download(page)
    expect(bytes.subarray(4, 12).toString() === 'ftypavif' || bytes.toString('latin1').startsWith(file || '-')).toBe(true)
    expect(bytes.length).toBeLessThan(source.length)
    expect(await size(page, bytes)).toEqual([200, 120])
  })
}

test('se non si può ridurre resta l’originale, con avviso', async ({ page }) => {
  await open(page)
  const original = await noise(page, 'image/jpeg', 0.1)
  await compress(page, 'piccola.jpg', original)
  await expect(page.getByText('Già ottimizzato')).toBeVisible()
  await expect(page.getByRole('slider')).toHaveCount(0)
  expect((await download(page)).bytes.equals(original)).toBe(true)
})

test('confronto da tastiera, accessibile anche a 320 px', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 700 })
  await open(page)
  await compress(page, 'rumore.jpg', await noise(page, 'image/jpeg', 1))
  const slider = page.getByRole('slider', { name: /Confronto/ })
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(slider).toHaveValue('51')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('le animazioni si rifiutano, i PNG animati restano animati', async ({ page }) => {
  await open(page)
  await compress(page, 'a.webp', await readFile('tests/fixtures/animata.webp'))
  await expect(page.getByRole('alert')).toContainText('animate')
  await open(page)
  await compress(page, 'a.png', await readFile('tests/fixtures/animata.png'))
  expect((await download(page)).bytes.toString('latin1').split('fcTL').length - 1).toBe(3)
})

test('con un file rotto il confronto usa il file giusto', async ({ page }) => {
  await open(page)
  await page.locator('input[type=file]').setInputFiles([
    { name: 'finta.png', mimeType: 'image/png', buffer: await readFile('tests/fixtures/finta.png') },
    { name: 'rumore.jpg', mimeType: 'image/jpeg', buffer: await noise(page, 'image/jpeg', 1) },
  ])
  await page.getByRole('button', { name: 'Comprimi', exact: true }).click()
  const before = page.getByRole('img', { name: 'Prima: rumore.jpg' })
  await expect.poll(() => before.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(200)
})

test('un file rotto spiega il problema', async ({ page }) => {
  await open(page)
  await compress(page, 'finta.png', await readFile('tests/fixtures/finta.png'))
  await expect(page.getByRole('alert')).toContainText('Non riesco a leggere')
})

test('con la dimensione massima il risultato ci sta', async ({ page }) => {
  await open(page)
  const original = await noise(page, 'image/jpeg', 1)
  const kb = Math.floor(original.length / 2000)
  await page.locator('input[type=file]').setInputFiles({ name: 'r.jpg', mimeType: 'image/jpeg', buffer: original })
  await page.getByLabel(/Dimensione massima/).fill(String(kb))
  await page.getByRole('button', { name: 'Comprimi', exact: true }).click()
  const { bytes } = await download(page)
  expect(bytes.length).toBeLessThanOrEqual(kb * 1000)
  // la qualità più alta che ci sta: non molto sotto l'obiettivo
  expect(bytes.length).toBeGreaterThan(kb * 800)
  await expect(page.getByText('Non riesco a scendere')).toHaveCount(0)
})

for (const [ext, type] of [['jpg', 'image/jpeg'], ['png', 'image/png']]) {
  test(`${ext}: obiettivo irraggiungibile segnalato`, async ({ page }) => {
    await open(page)
    await page.locator('input[type=file]').setInputFiles({ name: `r.${ext}`, mimeType: type, buffer: await noise(page, type, 1) })
    await page.getByLabel(/Dimensione massima/).fill('1')
    await page.getByRole('button', { name: 'Comprimi', exact: true }).click()
    await expect(page.getByText('Non riesco a scendere')).toBeVisible()
  })
}
