// Dopo la build: CSP nelle pagine, divisione dei file grandi, service worker, controllo di licenze e dimensioni, testi delle licenze, pagina 404.
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

export const MAX_BYTES = 26_214_400 // limite per file di Cloudflare Pages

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
  if (!charset.test(html)) throw new Error('Pagina senza <meta charset>: non so dove mettere la CSP')
  return html.replace(charset, (tag) => `${tag}<meta http-equiv="Content-Security-Policy" content="${policy}"/>`)
}

/** Vietata se ogni alternativa ("A OR B") contiene GPL o AGPL. LGPL è ammessa; una licenza non dichiarata no. */
export const isForbidden = (license?: string) =>
  !license || license.split(/\sOR\s/i).every((part) => /(^|[^L])GPL/i.test(part))

export const tooBig = (files: { path: string; size: number }[]) =>
  files.filter((f) => f.size > MAX_BYTES).map((f) => f.path)

export type Dependency = { path: string; name: string; version: string; license?: string }
export function productionDependencies(): Dependency[] {
  const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'))
  return Object.entries<any>(packages)
    // @napi-rs: canvas facoltativo di pdf.js per Node, nel sito non arriva
    .filter(([path, p]) => path && !p.dev && !p.devOptional && !path.includes('node_modules/@napi-rs/'))
    .map(([path, p]) => ({ path, name: path.split('node_modules/').at(-1)!, version: p.version, license: p.license }))
}

/** Motori e modelli per app/core/assets.ts: id → file da pubblicare a parti. */
const BIG_FILES: Record<string, string> = {
  'ort-wasm': 'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', // solo processore
  u2netp: 'models/u2netp.onnx', // rimuovi sfondo (release v0.0.0 di rembg)
}
const PART_BYTES = 20 * 1024 * 1024

export function splitParts(file: Buffer) {
  return Array.from({ length: Math.ceil(file.length / PART_BYTES) }, (_, i) => {
    const bytes = file.subarray(i * PART_BYTES, (i + 1) * PART_BYTES)
    return { sha256: createHash('sha256').update(bytes).digest('hex'), size: bytes.length, bytes }
  })
}

/** Finisce nel codice del sito (vite.config.ts), così le dimensioni si sanno prima di scaricare. */
export const assetManifest = () => Object.fromEntries(Object.entries(BIG_FILES).map(([id, path]) =>
  [id, splitParts(readFileSync(path)).map(({ sha256, size }) => ({ sha256, size }))]))

const SITE = 'https://drawerfile.pages.dev'
/** Le pagine /it e /en prerenderizzate, con la barra finale come le serve Cloudflare. */
export function sitemap(paths: string[]) {
  const urls = paths.filter((p) => /^\/(it|en)\/(.*\/)?index\.html$/.test(p)).sort()
    .map((p) => `<url><loc>${SITE}${p.replace(/index\.html$/, '')}</loc></url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

const PRECACHE_MAX = 512 * 1024
/** Struttura del sito (salvata alla prima visita) e motori (salvati al primo uso), come indirizzi pubblici. */
export function splitFiles(files: { path: string; size: number }[]) {
  const shell: string[] = []
  const engines: string[] = []
  for (const { path, size } of files) {
    if (path === '/404.html' || path === '/_headers') continue
    // Cloudflare serve le pagine con la barra finale: /it/index.html sarebbe un reindirizzamento
    if (path.endsWith('.wasm') || path.startsWith('/pdfjs-') || path.startsWith('/parts/') || size > PRECACHE_MAX) engines.push(path)
    else shell.push(path.replace(/index\.html$/, ''))
  }
  return { shell, engines }
}

// questi pacchetti non includono il testo: sta in scripts/licenses
const TEXT_ELSEWHERE = ['onnxruntime-web', 'onnxruntime-common', 'guid-typescript']

function licenseTexts(deps: Dependency[]): string {
  const texts = deps.flatMap(({ path, name, version, license }) => {
    const file = readdirSync(path).find((f) => /^(licen[sc]e|copying)/i.test(f))
    if (!file && TEXT_ELSEWHERE.includes(name)) return []
    if (!file) throw new Error(`Manca il testo della licenza di ${name}`)
    // jSquash tiene a parte la licenza del codec compilato (libwebp, oxipng)
    const codec = join(path, 'codec/LICENSE.codec.md')
    return [
      [`${name} ${version} (${license})`, readFileSync(join(path, file), 'utf8')],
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
  if (forbidden.length) throw new Error(`Licenze non ammesse: ${forbidden.map((d) => `${d.name} (${d.license})`).join(', ')}`)
  writeFileSync(join(root, 'licenses.txt'), licenseTexts(deps))

  // file che pdf.js scarica quando servono; fuori i Liberation (GPL) e il motore degli script nei PDF
  const pdfjs = 'node_modules/pdfjs-dist'
  const { version: pdfVersion } = JSON.parse(readFileSync(`${pdfjs}/package.json`, 'utf8'))
  for (const dir of ['cmaps', 'iccs', 'standard_fonts', 'wasm']) {
    cpSync(`${pdfjs}/${dir}`, join(root, `pdfjs-${pdfVersion}`, dir), { recursive: true, filter: (from) => !/Liberation|LIBERATION|quickjs|QUICKJS/.test(from) })
  }

  mkdirSync(join(root, 'parts'), { recursive: true })
  for (const part of Object.values(BIG_FILES).flatMap((path) => splitParts(readFileSync(path)))) {
    writeFileSync(join(root, 'parts', part.sha256), part.bytes)
  }

  // Vite copia anche il motore dentro assets/, ma la pagina usa solo le parti
  for (const name of readdirSync(join(root, 'assets'))) if (/^ort-.*\.wasm$/.test(name)) rmSync(join(root, 'assets', name))

  // senza 404.html Cloudflare risponde a ogni indirizzo sbagliato con la pagina iniziale, anche al posto di uno script
  if (existsSync(join(root, '__spa-fallback.html'))) renameSync(join(root, '__spa-fallback.html'), join(root, '404.html'))

  const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name))
  for (const path of files.filter((f) => f.endsWith('.html'))) writeFileSync(path, addCsp(readFileSync(path, 'utf8')))
  writeFileSync(join(root, 'sitemap.xml'), sitemap(files.map((path) => `/${relative(root, path).replaceAll('\\', '/')}`)))

  const big = tooBig(files.map((path) => ({ path, size: statSync(path).size })))
  if (big.length) throw new Error(`File oltre 25 MiB: ${big.join(', ')}`)

  const template = readFileSync('app/sw.js', 'utf8')
  const version = createHash('sha256').update(template)
  for (const path of files.sort()) version.update(path).update(readFileSync(path))
  const urls = files.map((path) => ({ path: `/${relative(root, path).replaceAll('\\', '/')}`, size: statSync(path).size }))
  const build = JSON.stringify({ version: version.digest('hex').slice(0, 12), ...splitFiles(urls) })
  writeFileSync(join(root, 'sw.js'), template.replace('= __BUILD__', () => `= ${build}`))
}

// non import.meta.main: su Node più vecchi manca e la build finirebbe senza CSP, in silenzio
if (process.argv[1]?.endsWith('postbuild.ts')) main()
