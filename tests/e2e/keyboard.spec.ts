import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { sampleFor, setup, tools } from './samples'

// 1280x720 at 200% zoom
test.use({ viewport: { width: 640, height: 360 }, reducedMotion: 'reduce' } as object)

const ready = (page: Page) => page.waitForSelector('html[data-ready]')
/** Tab until focus reaches the element; every stop must be visible and outlined. */
async function tabTo(page: Page, name: string | RegExp, role: 'button' | 'link' = 'button') {
  const target = page.getByRole(role, { name, exact: true }).first()
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab')
    const look = () => page.evaluate(() => {
      const el = document.activeElement as HTMLElement
      const shown = el.closest('label.choice') ?? el // real radios are hidden inside the label
      const box = shown.getBoundingClientRect()
      return {
        what: el.outerHTML.slice(0, 120), body: el === document.body,
        outline: el.tagName === 'VIDEO' || getComputedStyle(shown).outlineStyle !== 'none' /* video controls belong to the browser */, visible: box.bottom > 0 && box.top < innerHeight && box.width > 0,
      }
    })
    // WebKit scrolls to the element a few milliseconds after Tab
    await expect(async () => {
      const stop = await look()
      expect(stop, stop.what).toMatchObject({ body: false, outline: true, visible: true })
    }).toPass({ timeout: 2_000 })
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return
  }
  throw new Error(`Not reached with Tab: ${name}`)
}
const fits = async (page: Page) => {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(640)
}
const pickByKeyboard = async (page: Page, file: string) => {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5_000 }), page.keyboard.press('Enter')])
  await chooser.setFiles(file)
}

for (const tool of tools) {
  test(`${tool.id}: everything from the keyboard, 200% zoom`, async ({ page }) => {
    test.setTimeout(60_000)
    const text = tool.text.it
    page.on('filechooser', () => {}) // enables interception before pressing Enter: together, it sometimes comes late
    await page.goto(`/it/${text.slug}/`)
    await ready(page)
    await tabTo(page, 'Scegli i file')
    await pickByKeyboard(page, sampleFor(tool))
    await expect(page.getByRole('list', { name: 'File scelti' })).toBeFocused()
    await setup[tool.id]?.(page)
    await fits(page)
    await tabTo(page, text.action)
    await page.keyboard.press('Enter')
    const done = page.getByRole('heading', { name: 'Fatto' })
    const confirm = page.getByText('La prima volta questo strumento')
    await expect(done.or(confirm)).toBeVisible({ timeout: 60_000 })
    if (await confirm.isVisible()) {
      await expect(confirm).toBeFocused()
      await tabTo(page, 'Scarica e continua')
      await page.keyboard.press('Enter')
    }
    await expect(done).toBeFocused({ timeout: 60_000 })
    await fits(page)
    await tabTo(page, /^Scarica /, 'link')
    await tabTo(page, 'Cambia opzioni')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: text.action, exact: true })).toBeFocused()
    await page.getByRole('button', { name: 'Togli tutto' }).press('Enter')
    await expect(page.getByRole('button', { name: 'Scegli i file' })).toBeFocused()
  })
}

test('when the page changes, focus goes to the title', async ({ page }) => {
  await page.goto('/it/')
  await ready(page)
  await page.getByRole('link', { name: /^Comprimi immagine/ }).press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Comprimi immagine' })).toBeFocused()
  await page.getByRole('link', { name: 'English' }).press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Compress image' })).toBeFocused()
})

test('numeric fields accept every typed digit', async ({ page }) => {
  await page.goto('/it/comprimi-video/')
  await ready(page)
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/video.mp4')
  const max = page.getByRole('spinbutton')
  await max.pressSequentially('0.5')
  await expect(max).toHaveValue('0.5')

  await page.goto('/it/taglia-video/')
  await ready(page)
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/video.mp4')
  const start = page.getByRole('spinbutton', { name: 'Inizio (secondi)' })
  const end = page.getByRole('spinbutton', { name: 'Fine (secondi)' })
  await start.fill('2')
  await end.fill('')
  await end.pressSequentially('3.5')
  await expect(end).toHaveValue('3.5')
  await end.fill('')
  await end.pressSequentially('1')
  await end.press('Tab') // out of range: corrected on leaving
  await expect(end).toHaveValue('2.1')
})

test('a dragged file of the wrong type is not accepted, and it says so', async ({ page }) => {
  await page.goto('/it/heic-in-jpg/')
  await ready(page)
  const drop = (names: string[]) => page.evaluate((names) => {
    const data = new DataTransfer()
    for (const name of names) data.items.add(new File(['x'], name))
    document.querySelector('.drop')!.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }))
  }, names)
  await drop(['foto.png'])
  await expect(page.getByRole('alert')).toContainText('foto.png')
  await drop(['foto.png', 'foto.HEIC'])
  await expect(page.getByRole('list', { name: 'File scelti' }).getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('alert')).toContainText('foto.png')
})
