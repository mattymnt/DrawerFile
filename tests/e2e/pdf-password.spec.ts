import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const field = (page: Page) => page.getByLabel('Password', { exact: true })
async function open(page: Page, file: Parameters<ReturnType<Page['locator']>['setInputFiles']>[0]) {
  await page.goto('/it/password-pdf/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles(file)
}
async function apply(page: Page) {
  await page.getByRole('button', { name: 'Applica' }).click()
}

test('adds a password, refuses a wrong one, removes the right one', async ({ page }) => {
  await open(page, 'tests/fixtures/pdf/browser.pdf')
  await apply(page)
  await expect(page.getByRole('alert')).toContainText('Scrivi la password')

  await field(page).fill('pässword')
  await apply(page)
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: /^Scarica / }).click()])
  const locked = readFileSync(await download.path())
  expect(locked.toString('latin1')).toContain('/Encrypt')

  await open(page, { name: 'protetto.pdf', mimeType: 'application/pdf', buffer: locked })
  await page.locator('label.choice', { hasText: 'Togli la password' }).click()
  await field(page).fill('sbagliata')
  await apply(page)
  await expect(page.getByRole('alert')).toContainText('La password non è giusta')
  await field(page).fill('pässword')
  await apply(page)
  await expect(page.getByRole('heading', { name: 'Fatto' })).toBeVisible()
})
