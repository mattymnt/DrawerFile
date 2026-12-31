import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const open = async (page: Page) => {
  await page.goto('/it/ridimensiona-immagine')
  await page.waitForSelector('html[data-ready]')
}
/** 300×100: tre fasce verticali rossa, verde e blu */
const stripes = async (page: Page) =>
  Buffer.from(
    await page.evaluate(async () => {
      const c = new OffscreenCanvas(300, 100)
      const ctx = c.getContext('2d')!
      for (const [i, color] of ['#f00', '#0f0', '#00f'].entries()) {
        ctx.fillStyle = color
        ctx.fillRect(i * 100, 0, 100, 100)
      }
      return Array.from(new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()))
    }),
  )
async function resize(page: Page, choose: () => Promise<void>) {
  await open(page)
  await page.locator('input[type=file]').setInputFiles({ name: 'fasce.png', mimeType: 'image/png', buffer: await stripes(page) })
  await choose()
  await page.getByRole('button', { name: 'Ridimensiona', exact: true }).click()
  const wait = page.waitForEvent('download')
  await page.getByRole('link', { name: /^Scarica/ }).click()
  const d = await wait
  expect(d.suggestedFilename()).toBe('fasce.png')
  return page.evaluate(async (b64) => {
    const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]))
    const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d')!
    c.drawImage(bmp, 0, 0)
    const at = (x: number) => [...c.getImageData(x, 0, 1, 1).data.slice(0, 3)]
    return { w: bmp.width, h: bmp.height, left: at(0), right: at(bmp.width - 1) }
  }, (await readFile((await d.path())!)).toString('base64'))
}

test('larghezza in pixel: le proporzioni restano', async ({ page }) => {
  const r = await resize(page, async () => {
    await page.locator('label.choice', { hasText: 'Pixel' }).click()
    await page.getByLabel('Larghezza (px)').fill('150')
  })
  expect(r).toMatchObject({ w: 150, h: 50 })
})

test('1:1 ritaglia al centro', async ({ page }) => {
  const r = await resize(page, async () => {
    await page.locator('label.choice', { hasText: 'Formato pronto' }).click()
  })
  expect(r).toEqual({ w: 100, h: 100, left: [0, 255, 0], right: [0, 255, 0] })
})

test('le immagini animate si rifiutano', async ({ page }) => {
  for (const name of ['animata.webp', 'animata.png']) {
    await open(page)
    await page.locator('input[type=file]').setInputFiles(`tests/fixtures/${name}`)
    await page.getByRole('button', { name: 'Ridimensiona', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('animate')
  }
})

test('opzioni accessibili anche a 320 px', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 700 })
  await open(page)
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/rosso.heic')
  await page.locator('label.choice', { hasText: 'Pixel' }).click()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
