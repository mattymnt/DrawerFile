import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const open = async (page: Page, slug: string, fixture?: string) => {
  await page.goto(`/it/${slug}`)
  await page.waitForSelector('html[data-ready]')
  if (fixture) await page.locator('input[type=file]').setInputFiles(`tests/fixtures/${fixture}`)
}
/** Duration, size and weight of the result, as read by the browser. */
async function result(page: Page, name: string) {
  const link = page.getByRole('link', { name: `Scarica ${name}` })
  await expect(link).toBeVisible({ timeout: 30_000 })
  return page.evaluate(async (url) => {
    const blob = await (await fetch(url)).blob()
    const video = document.createElement('video')
    video.src = URL.createObjectURL(blob)
    await new Promise((ok, fail) => { video.onloadedmetadata = ok; video.onerror = fail })
    return { duration: video.duration, width: video.videoWidth, size: blob.size }
  }, (await link.getAttribute('href'))!)
}
const axe = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
const narrow = async (page: Page) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 700 })
}

test('MP4 to WebM and MKV, also without audio: duration is kept', async ({ page }) => {
  await narrow(page)
  await open(page, 'converti-video', 'video.mp4')
  await axe(page)
  await page.getByText('MKV', { exact: true }).click()
  await page.getByRole('button', { name: 'Converti' }).click()
  expect(Math.abs((await result(page, 'video.mkv')).duration - 4)).toBeLessThan(0.1)

  await page.getByRole('button', { name: 'Altri file' }).click()
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/muto.mp4')
  await page.getByText('WebM', { exact: true }).click()
  await page.getByRole('button', { name: 'Converti' }).click()
  const out = await result(page, 'muto.webm')
  expect(Math.abs(out.duration - 4)).toBeLessThan(0.1)
  expect(out.width).toBe(320)
})

test('unreadable codec and AVI: unsupported format message', async ({ page }) => {
  await open(page, 'converti-video', 'old.avi')
  await expect(page.getByRole('alert')).toContainText('non accetta: old.avi')
  for (const file of ['codec.mp4', 'old.avi']) {
    await open(page, 'converti-video')
    // also the AVI with a changed extension
    await page.locator('input[type=file]').setInputFiles({ name: 'prova.mp4', mimeType: 'video/mp4', buffer: readFileSync(`tests/fixtures/${file}`) })
    await page.getByRole('button', { name: 'Converti' }).click()
    // the first load of the video engine can take over 5 s on a busy CI runner
    await expect(page.getByRole('alert')).toContainText('non è supportato', { timeout: 20_000 })
  }
})

test('compress: fits the requested size; an impossible one is reported right away', async ({ page }) => {
  await narrow(page)
  await open(page, 'comprimi-video', 'video.mp4')
  await axe(page)
  const field = page.getByLabel('Dimensione massima in MB')
  await field.fill('0.05')
  await expect(page.getByText('Troppo piccola')).toBeVisible()
  await page.getByRole('button', { name: 'Comprimi' }).click()
  await expect(page.getByRole('alert')).toContainText('troppo piccola')
  await field.fill('0.4')
  await page.getByRole('button', { name: 'Comprimi' }).click()
  const out = await result(page, 'video.mp4')
  expect(out.size).toBeLessThanOrEqual(400_000)
  expect(Math.abs(out.duration - 4)).toBeLessThan(0.1)
})

test('trim from 1 to 3 seconds, from the keyboard', async ({ page }) => {
  await narrow(page)
  await open(page, 'taglia-video', 'video.mp4')
  const start = page.getByRole('spinbutton', { name: 'Inizio (secondi)' })
  const end = page.getByRole('spinbutton', { name: 'Fine (secondi)' })
  await expect(end).toHaveValue('4')
  await axe(page)
  await start.fill('1')
  await page.getByRole('slider', { name: 'Fine, secondi' }).focus()
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowLeft')
  await expect(end).toHaveValue('3')
  await end.fill('0.5')
  await end.blur()
  await expect(end).toHaveValue('1.1')
  await end.fill('3')
  await page.getByRole('button', { name: 'Taglia' }).click()
  expect(Math.abs((await result(page, 'video.mp4')).duration - 2)).toBeLessThan(0.1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('temporary files of closed tabs are deleted, those of an open tab are not', async ({ page, context }) => {
  await open(page, 'converti-video')
  test.skip(await page.evaluate(() => navigator.storage.getDirectory().then(() => false, () => true)), 'browser without private storage')
  await page.evaluate(async () => {
    await new Promise<void>((ok) => { void navigator.locks.request('tmp-open', () => { ok(); return new Promise(() => {}) }) }) // as on the site: lock first, then the file
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('temp', { create: true })
    await dir.getFileHandle('closed_1.mp4', { create: true })
    await dir.getFileHandle('open_1.mp4', { create: true })
  })
  const other = await context.newPage()
  await open(other, 'converti-video')
  await expect.poll(() => other.evaluate(async () => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('temp')
    const names: string[] = []
    for await (const name of (dir as any).keys()) names.push(name)
    return names
  })).toEqual(['open_1.mp4'])
})

test.describe('without private storage (Safari in private browsing)', () => {
  test.use({ serviceWorkers: 'block' })
  test('the video is converted in memory', async ({ page }) => {
    let patched = false
    await page.route(/\/assets\/worker-[^/]*\.js$/, async (route) => {
      const response = await route.fetch()
      patched = true
      await route.fulfill({ response, body: `StorageManager.prototype.getDirectory = () => Promise.reject(new Error('no'));${await response.text()}` })
    })
    await open(page, 'converti-video', 'video.mp4')
    await page.getByText('MKV', { exact: true }).click()
    await page.getByRole('button', { name: 'Converti' }).click()
    expect(Math.abs((await result(page, 'video.mkv')).duration - 4)).toBeLessThan(0.1)
    expect(patched).toBe(true)
  })
})
