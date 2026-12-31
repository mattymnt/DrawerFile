import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

for (const [path, action, download] of [
  ['/it/heic-in-jpg', 'Converti in JPG', /^Scarica/],
  ['/en/heic-to-jpg', 'Convert to JPG', /^Download/],
] as const) {
  test(`${path}: un HEIC diventa un JPG`, async ({ page }) => {
    await page.goto(path)
    await page.waitForSelector('html[data-ready]')
    await expect(page.locator('input[type=file]')).toHaveAttribute('accept', '.heic,.heif')
    await page.locator('input[type=file]').setInputFiles('tests/fixtures/rosso.heic')
    await page.getByRole('button', { name: action }).click()
    const wait = page.waitForEvent('download')
    await page.getByRole('link', { name: download }).click()
    const file = await wait
    expect(file.suggestedFilename()).toBe('rosso.jpg')
    expect([...(await readFile((await file.path())!)).subarray(0, 2)]).toEqual([0xff, 0xd8])
  })
}
