import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

test('"Add files" appends to the list and focus goes to it', async ({ page }) => {
  await page.goto('/it/unisci-dividi-pdf/')
  await page.waitForSelector('html[data-ready]')
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/pagina.pdf')
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Aggiungi file' }).click()])
  await chooser.setFiles({ name: 'seconda.pdf', mimeType: 'application/pdf', buffer: readFileSync('tests/fixtures/pagina.pdf') })
  const list = page.getByRole('list', { name: 'File scelti' })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await expect(list.getByRole('listitem').first()).toContainText('pagina.pdf')
  await expect(list).toBeFocused()
})
