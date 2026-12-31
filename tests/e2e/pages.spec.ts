import { expect, test } from '@playwright/test'

const pages = [
  { path: '/it/', lang: 'it', title: /Strumenti gratuiti/ },
  { path: '/en/', lang: 'en', title: /Free tools/ },
]

for (const p of pages) {
  test(`${p.path}: language, title, description and alternates`, async ({ page, request }) => {
    // the content must already be in the HTML, without JavaScript
    const html = await (await request.get(p.path)).text()
    expect(html).toContain(`lang="${p.lang}"`)
    expect(html).toContain('<h1')

    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.goto(p.path)
    await expect(page).toHaveTitle(p.title)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /.{20,}/)
    await expect(page.locator('link[hreflang=it]')).toHaveAttribute('href', 'https://drawerfile.pages.dev/it/')
    await expect(page.locator('link[hreflang=en]')).toHaveAttribute('href', 'https://drawerfile.pages.dev/en/')
    expect(errors).toEqual([])
  })
}

test.describe('root', () => {
  test.use({ locale: 'it-IT' })
  test('sends to the browser language', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/it\/$/)
  })
})

test.describe('root without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('offers the two links', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Italiano' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'English' })).toBeVisible()
  })
})
