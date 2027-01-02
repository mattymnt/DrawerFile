import { expect, test } from '@playwright/test'
import { tools } from './samples'

const SITE = 'https://drawerfile.pages.dev'

test('every tool page targets a search and describes itself', async ({ request }) => {
  for (const tool of tools) {
    for (const lang of ['it', 'en'] as const) {
      const text = tool.text[lang]
      const url = `${SITE}/${lang}/${text.slug}/`
      const html = await (await request.get(`/${lang}/${text.slug}/`)).text()
      expect(html).toContain(`<title>${text.seoTitle} | DrawerFile</title>`)
      expect(html).toContain(`<link rel="canonical" href="${url}"/>`)
      expect(html).toContain(`hrefLang="x-default" href="${SITE}/en/${tool.text.en.slug}/"`)
      expect(html).toContain(`<meta property="og:url" content="${url}"/>`)
      expect(html).toContain('"@type":"WebApplication"')
    }
  }
})

test('the home pages are tagged too', async ({ request }) => {
  const html = await (await request.get('/it/')).text()
  expect(html).toContain(`<link rel="canonical" href="${SITE}/it/"/>`)
  expect(html).toMatch(/<title>[^<]+\| DrawerFile<\/title>/)
})
