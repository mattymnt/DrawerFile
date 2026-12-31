import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('converti → comprimi senza scegliere di nuovo il file', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/it/converti-immagine')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/rosso.heic')
  await page.getByRole('button', { name: 'Converti', exact: true }).click()
  const next = page.getByRole('navigation', { name: 'Continua con il risultato' })
  await expect(next.getByRole('link', { name: 'Converti immagine' })).toHaveCount(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await next.getByRole('link', { name: 'Comprimi immagine' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comprimi immagine')
  await expect(page.getByText('rosso.jpg')).toBeVisible()
  await page.getByRole('button', { name: 'Comprimi', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Fatto' })).toBeVisible()
})
