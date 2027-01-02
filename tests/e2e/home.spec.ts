import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page) => {
  await page.goto('/it/')
  await page.waitForSelector('html[data-ready]')
}
const card = (page: Page) => page.getByRole('link', { name: /Converti immagine/ })

test('searches by format and announces the results', async ({ page }) => {
  await open(page)
  await page.getByRole('searchbox').fill('heic')
  await expect(card(page)).toBeVisible()
  await expect(page.getByRole('status')).toContainText('6')
  await page.getByRole('searchbox').fill('zzz')
  await expect(card(page)).toHaveCount(0)
  await page.getByRole('searchbox').fill('')
  await expect(card(page)).toBeVisible()
})

test('a file dropped on the home page arrives already loaded in the tool', async ({ page }) => {
  await open(page)
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/rosso.heic')
  await card(page).click()
  await expect(page).toHaveURL(/converti-immagine/)
  await expect(page.getByText('rosso.heic')).toBeVisible()
})

test('file preview, scroll to the tools and X to remove it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 700 })
  await open(page)
  for (const name of ['trasparente.png', 'rosso.heic']) {
    await page.locator('input[type=file]').setInputFiles(`tests/fixtures/${name}`)
    const preview = page.getByRole('img', { name: `Anteprima: ${name}` })
    await expect(preview).toBeInViewport()
    await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    await expect(card(page)).toBeInViewport()
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Togli il file' }).click()
  await expect(page.getByText('rosso.heic')).toHaveCount(0)
  await expect(page.getByRole('img', { name: /Anteprima/ })).toHaveCount(0)
})

test('at 1080p the first cards are visible without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 945 }) // 1080 minus the browser bars
  await open(page)
  await expect(card(page)).toBeInViewport({ ratio: 1 })
})

test('the chosen theme survives a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await open(page)
  await page.getByRole('button', { name: /Tema/ }).click()
  await page.getByRole('button', { name: /Tema/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

for (const theme of ['light', 'dark'] as const) {
  test(`accessible home in ${theme} theme, also at 320 px`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 320, height: 700 })
    await open(page)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })
}

test('the title inside the card has no box of its own', async ({ page }) => {
  await open(page)
  const title = card(page).getByText('Converti immagine', { exact: true })
  await expect(title).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(title).toHaveCSS('padding-top', '0px')
})

test('if the tools are already visible, the page does not scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 945 })
  await open(page)
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/rosso.heic')
  await expect(card(page)).toBeInViewport({ ratio: 1 })
  await page.waitForTimeout(600) // the time of a smooth scroll, if one started
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('a full drawer shows six tools and opens the rest', async ({ page, request }) => {
  await open(page)
  const pdf = page.locator('section', { has: page.getByRole('heading', { name: 'PDF', exact: true }) })
  const cards = pdf.getByRole('link')
  await expect(cards).toHaveCount(6)
  await expect(cards.first()).toContainText('Unisci e dividi PDF')
  const more = pdf.getByRole('button', { name: 'Mostra tutti: 7' })
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await more.press('Enter')
  await expect(cards).toHaveCount(7)
  await expect(pdf.getByRole('button', { name: 'Mostra di meno' })).toHaveAttribute('aria-expanded', 'true')
  await expect(cards.nth(6)).toBeFocused()

  // the hidden links are in the page for search engines
  expect(await (await request.get('/it/')).text()).toContain('href="/it/password-pdf')
})

test('a search, a category or a file show every matching tool', async ({ page }) => {
  await open(page)
  const password = page.getByRole('link', { name: /^Password PDF/ })
  const buttons = page.getByRole('button', { name: /^Mostra / })
  await expect(password).toBeHidden()
  await page.getByRole('button', { name: 'PDF', exact: true }).click()
  await expect(password).toBeVisible()
  await expect(buttons).toHaveCount(0)
  await page.getByRole('button', { name: 'Tutti', exact: true }).click()
  await page.getByRole('searchbox').fill('pdf')
  await expect(password).toBeVisible()
  await expect(buttons).toHaveCount(0)
  await page.getByRole('searchbox').fill('')
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/pagina.pdf')
  await expect(password).toBeVisible()
  await expect(buttons).toHaveCount(0)
})

// WebKit seems able to report the first worker as controlling the page while it is still listed as waiting
for (const [active, shown] of [[false, 0], [true, 1]] as const) {
  test(`a waiting worker ${active ? 'replacing an active one is' : 'on a first visit is not'} announced as an update`, async ({ page }) => {
    await page.addInitScript((active) => {
      navigator.serviceWorker.register = async () => Object.assign(new EventTarget(), { waiting: {}, active: active ? {} : null }) as unknown as ServiceWorkerRegistration
      Object.defineProperty(navigator.serviceWorker, 'controller', { get: () => ({}) })
    }, active)
    await open(page)
    await page.waitForTimeout(300) // the registration resolves after the page is ready
    await expect(page.getByRole('button', { name: 'Aggiorna' })).toHaveCount(shown)
  })
}
