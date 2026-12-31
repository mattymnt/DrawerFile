import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { addCsp, isForbidden, MAX_BYTES, splitFiles, splitParts, tooBig, sitemap } from './postbuild'

test('la CSP contiene gli hash dei soli script in linea e precede tutti gli script', () => {
  const html = '<html><head><meta charSet="utf-8"/><script>a("$&")</script><script type="module" src="/x.js"></script></head><body><script type="module">b()</script></body></html>'
  const out = addCsp(html)
  const hash = (s: string) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`
  expect(out).toContain(`script-src 'self' 'wasm-unsafe-eval' ${hash('a("$&")')} ${hash('b()')};`)
  expect(out.match(/sha256-/g)).toHaveLength(2)
  expect(out.indexOf('Content-Security-Policy')).toBeLessThan(out.indexOf('<script'))
  expect(out).toContain('<script>a("$&")</script>')
})

test('senza il punto di inserimento la build si ferma', () => {
  expect(() => addCsp('<html></html>')).toThrow()
})

test('licenze: GPL e AGPL no, LGPL e doppia licenza sì, sconosciuta no', () => {
  for (const bad of ['GPL-3.0', 'AGPL-3.0-only', 'MIT AND GPL-2.0', '(GPL-2.0 OR AGPL-3.0)', undefined]) expect(isForbidden(bad)).toBe(true)
  for (const ok of ['MIT', 'LGPL-3.0', '(MIT OR GPL-3.0)', 'Apache-2.0']) expect(isForbidden(ok)).toBe(false)
})

test('limite per file: 25 MiB esatti passano', () => {
  expect(tooBig([{ path: 'a', size: MAX_BYTES }, { path: 'b', size: MAX_BYTES + 1 }])).toEqual(['b'])
})

test('offline: subito la struttura, i motori solo dopo il primo uso', () => {
  const size = 1000
  expect(splitFiles([
    { path: '/index.html', size }, { path: '/it/index.html', size }, { path: '/404.html', size }, { path: '/_headers', size },
    { path: '/assets/a.js', size }, { path: '/assets/heic.js', size: 2_000_000 }, { path: '/assets/a.wasm', size }, { path: '/pdfjs-6/cmaps/a.bcmap', size }, { path: '/parts/ab', size },
  ])).toEqual({ shell: ['/', '/it/', '/assets/a.js'], engines: ['/assets/heic.js', '/assets/a.wasm', '/pdfjs-6/cmaps/a.bcmap', '/parts/ab'] })
})

test('file grandi: parti da 20 MiB al massimo, ognuna con il suo SHA-256', () => {
  const parts = splitParts(Buffer.alloc(MAX_BYTES + 1, 'a'))
  expect(parts.map((p) => p.size)).toEqual([20 * 1024 * 1024, MAX_BYTES + 1 - 20 * 1024 * 1024])
  expect(parts[1].sha256).toBe(createHash('sha256').update('a'.repeat(parts[1].size)).digest('hex'))
})

test('sitemap: solo le pagine it e en, con la barra finale', () => {
  const xml = sitemap(['/index.html', '/404.html', '/it/index.html', '/en/privacy/index.html', '/assets/a.js'])
  expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual(['https://drawerfile.pages.dev/en/privacy/', 'https://drawerfile.pages.dev/it/'])
})
