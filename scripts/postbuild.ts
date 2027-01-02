// After the build: CSP in pages, big file splitting, service worker, license and size checks, license texts, 404 page.
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { SITE } from '../app/core/site.ts'

export const MAX_BYTES = 26_214_400 // Cloudflare Pages per-file limit

export function addCsp(html: string): string {
  const hashes = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
    .map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`)
  const policy = [
    "default-src 'self'",
    "connect-src 'self' blob:",
    ["script-src 'self' 'wasm-unsafe-eval'", ...new Set(hashes)].join(' '),
    "worker-src 'self' blob:",
    "img-src 'self' blob: data:",
    "media-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ')
  const charset = /<meta charset="utf-8"\s*\/?>/i
  if (!charset.test(html)) throw new Error('Page without <meta charset>: no place to put the CSP')
  return html.replace(charset, (tag) => `${tag}<meta http-equiv="Content-Security-Policy" content="${policy}"/>`)
}

/** Forbidden if every alternative ("A OR B") contains GPL or AGPL. LGPL is allowed; an undeclared license is not. */
export const isForbidden = (license?: string) =>
  !license || license.split(/\sOR\s/i).every((part) => /(^|[^L])GPL/i.test(part))

export const tooBig = (files: { path: string; size: number }[]) =>
  files.filter((f) => f.size > MAX_BYTES).map((f) => f.path)

export type Dependency = { path: string; name: string; version: string; license?: string }
export function productionDependencies(): Dependency[] {
  const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'))
  return Object.entries<any>(packages)
    // @napi-rs: pdf.js's optional canvas for Node, never reaches the site
    .filter(([path, p]) => path && !p.dev && !p.devOptional && !path.includes('node_modules/@napi-rs/'))
    .map(([path, p]) => ({ path, name: path.split('node_modules/').at(-1)!, version: p.version, license: p.license }))
}

/** Engines and models for app/core/assets.ts: id → file to publish in parts. */
const BIG_FILES: Record<string, string> = {
  'ort-wasm': 'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', // CPU only
  u2netp: 'models/u2netp.onnx', // background removal (rembg release v0.0.0)
}
const PART_BYTES = 20 * 1024 * 1024

export function splitParts(file: Buffer) {
  return Array.from({ length: Math.ceil(file.length / PART_BYTES) }, (_, i) => {
    const bytes = file.subarray(i * PART_BYTES, (i + 1) * PART_BYTES)
    return { sha256: createHash('sha256').update(bytes).digest('hex'), size: bytes.length, bytes }
  })
}

/** Ends up in the site's code (vite.config.ts), so sizes are known before downloading. */
export const assetManifest = () => Object.fromEntries(Object.entries(BIG_FILES).map(([id, path]) =>
  [id, splitParts(readFileSync(path)).map(({ sha256, size }) => ({ sha256, size }))]))

/** The prerendered /it and /en pages, with the trailing slash as Cloudflare serves them. */
export function sitemap(paths: string[]) {
  const urls = paths.filter((p) => /^\/(it|en)\/(.*\/)?index\.html$/.test(p)).sort()
    .map((p) => `<url><loc>${SITE}${p.replace(/index\.html$/, '')}</loc></url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

const PRECACHE_MAX = 512 * 1024
/** Site shell (saved on first visit) and engines (saved on first use), as public addresses. */
export function splitFiles(files: { path: string; size: number }[]) {
  const shell: string[] = []
  const engines: string[] = []
  for (const { path, size } of files) {
    if (path === '/404.html' || path === '/_headers') continue
    // Cloudflare serves pages with a trailing slash: /it/index.html would be a redirect
    if (path.endsWith('.wasm') || path.startsWith('/pdfjs-') || path.startsWith('/pdf-fonts/') || path.startsWith('/parts/') || size > PRECACHE_MAX) engines.push(path)
    else shell.push(path.replace(/index\.html$/, ''))
  }
  return { shell, engines }
}

// these packages don't include the text: it is in scripts/licenses
const TEXT_ELSEWHERE = ['onnxruntime-web', 'onnxruntime-common', 'guid-typescript']

function licenseTexts(deps: Dependency[]): string {
  const texts = deps.flatMap(({ path, name, version, license }) => {
    const file = readdirSync(path).find((f) => /^(licen[sc]e|copying)/i.test(f))
    if (!file && TEXT_ELSEWHERE.includes(name)) return []
    if (!file) throw new Error(`Missing license text for ${name}`)
    // jSquash keeps the compiled codec's license apart (libwebp, oxipng)
    const codec = join(path, 'codec/LICENSE.codec.md')
    return [
      [`${name} ${version} (${license})`, readFileSync(join(path, file), 'utf8')],
      // bundled third-party code keeps its license apart (LICENSE.pdfium)
      ...readdirSync(path).filter((f) => f !== file && /^license\./i.test(f)).map((f) => [`${name}: ${f}`, readFileSync(join(path, f), 'utf8')]),
      ...(existsSync(codec) ? [[`${name}: codec`, readFileSync(codec, 'utf8')]] : []),
    ]
  })
  for (const file of readdirSync('scripts/licenses')) texts.push([file.replace('.txt', ''), readFileSync(join('scripts/licenses', file), 'utf8')])
  return texts.map(([title, text]) => `${'='.repeat(72)}\n${title}\n${'='.repeat(72)}\n\n${text.trim()}\n`).join('\n')
}

function main() {
  const root = 'build/client'
  const deps = productionDependencies()
  const forbidden = deps.filter((d) => isForbidden(d.license))
  if (forbidden.length) throw new Error(`Licenses not allowed: ${forbidden.map((d) => `${d.name} (${d.license})`).join(', ')}`)
  writeFileSync(join(root, 'licenses.txt'), licenseTexts(deps))

  // files pdf.js downloads when needed; Liberation (GPL) and the PDF script engine are left out
  const pdfjs = 'node_modules/pdfjs-dist'
  const { version: pdfVersion } = JSON.parse(readFileSync(`${pdfjs}/package.json`, 'utf8'))
  for (const dir of ['cmaps', 'iccs', 'standard_fonts', 'wasm']) {
    cpSync(`${pdfjs}/${dir}`, join(root, `pdfjs-${pdfVersion}`, dir), { recursive: true, filter: (from) => !/Liberation|LIBERATION|quickjs|QUICKJS/.test(from) })
  }

  mkdirSync(join(root, 'parts'), { recursive: true })
  for (const part of Object.values(BIG_FILES).flatMap((path) => splitParts(readFileSync(path)))) {
    writeFileSync(join(root, 'parts', part.sha256), part.bytes)
  }

  // Vite also copies the engine into assets/, but the page only uses the parts
  for (const name of readdirSync(join(root, 'assets'))) if (/^ort-.*\.wasm$/.test(name)) rmSync(join(root, 'assets', name))

  // without 404.html Cloudflare answers every wrong address with the home page, even in place of a script
  if (existsSync(join(root, '__spa-fallback.html'))) renameSync(join(root, '__spa-fallback.html'), join(root, '404.html'))

  const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name))
  for (const path of files.filter((f) => f.endsWith('.html'))) writeFileSync(path, addCsp(readFileSync(path, 'utf8')))
  writeFileSync(join(root, 'sitemap.xml'), sitemap(files.map((path) => `/${relative(root, path).replaceAll('\\', '/')}`)))

  const big = tooBig(files.map((path) => ({ path, size: statSync(path).size })))
  if (big.length) throw new Error(`Files over 25 MiB: ${big.join(', ')}`)

  const template = readFileSync('app/sw.js', 'utf8')
  const version = createHash('sha256').update(template)
  for (const path of files.sort()) version.update(path).update(readFileSync(path))
  const urls = files.map((path) => ({ path: `/${relative(root, path).replaceAll('\\', '/')}`, size: statSync(path).size }))
  const build = JSON.stringify({ version: version.digest('hex').slice(0, 12), ...splitFiles(urls) })
  writeFileSync(join(root, 'sw.js'), template.replace('= __BUILD__', () => `= ${build}`))
}

// not import.meta.main: older Node lacks it and the build would end without CSP, silently
if (process.argv[1]?.endsWith('postbuild.ts')) main()
