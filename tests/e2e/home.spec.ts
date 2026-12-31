import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page) => {
  await page.goto('/it/')
  await page.waitForSelector('html[data-ready]')
}
const card = (page: Page) => page.getByRole('link', { name: /Converti immagine/ })

test('cerca per formato e annuncia i risultati', async ({ page }) => {
  await open(page)
  await page.getByRole('searchbox').fill('heic')
  await expect(card(page)).toBeVisible()
  await expect(page.getByRole('status')).toContainText('5')
  await page.getByRole('searchbox').fill('zzz')
  await expect(card(page)).toHaveCount(0)
  await page.getByRole('searchbox').fill('')
  await expect(card(page)).toBeVisible()
})

test('un file lasciato sulla home arriva già caricato nel tool', async ({ page }) => {
  await open(page)
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/rosso.heic')
  await card(page).click()
  await expect(page).toHaveURL(/converti-immagine/)
  await expect(page.getByText('rosso.heic')).toBeVisible()
})

test('anteprima del file, scorrimento agli strumenti e X per toglierlo', async ({ page }) => {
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

test('a 1080p le prime schede si vedono senza scorrere', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 945 }) // 1080 meno le barre del browser
  await open(page)
  await expect(card(page)).toBeInViewport({ ratio: 1 })
})

test('il tema scelto resta dopo il ricaricamento', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await open(page)
  await page.getByRole('button', { name: /Tema/ }).click()
  await page.getByRole('button', { name: /Tema/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

for (const theme of ['light', 'dark'] as const) {
  test(`home accessibile in tema ${theme}, anche a 320 px`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 320, height: 700 })
    await open(page)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })
}

test('il titolo dentro la scheda non ha un riquadro suo', async ({ page }) => {
  await open(page)
  const title = card(page).getByText('Converti immagine', { exact: true })
  await expect(title).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(title).toHaveCSS('padding-top', '0px')
})

test('se gli strumenti si vedono già, la pagina non scorre', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 945 })
  await open(page)
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/rosso.heic')
  await expect(card(page)).toBeInViewport({ ratio: 1 })
  await page.waitForTimeout(600) // il tempo di uno scorrimento morbido, se partisse
  expect(await page.evaluate(() => scrollY)).toBe(0)
})
