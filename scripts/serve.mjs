// Serves build/<folder> like Cloudflare Pages: _headers, trailing slash, 404.html.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'

const [dir = 'client', port = '4173'] = process.argv.slice(2)
const root = join(process.cwd(), 'build', dir)
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
}

const rules = []
for (const line of (await readFile(join(root, '_headers'), 'utf8').catch(() => '')).split(/\r?\n/)) {
  if (!line.trim() || line.startsWith('#')) continue
  if (/^\s/.test(line)) rules.at(-1).headers.push([line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim()])
  else rules.push({ path: line.trim(), headers: [] })
}
const headersFor = (path) => {
  const headers = new Headers()
  for (const rule of rules) {
    const match = rule.path.endsWith('*') ? path.startsWith(rule.path.slice(0, -1)) : path === rule.path
    if (match) for (const [name, value] of rule.headers) headers.append(name, value)
  }
  return headers
}

createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url, 'http://x')
  const headers = headersFor(pathname)
  const send = async (status, file) => {
    const body = await readFile(file)
    headers.set('Content-Type', types[extname(file)] ?? 'application/octet-stream')
    res.writeHead(status, Object.fromEntries(headers)).end(body)
  }
  try {
    let file = normalize(join(root, decodeURIComponent(pathname)))
    if (file !== root && !file.startsWith(root + sep)) throw new Error('outside the folder')
    if ((await stat(file)).isDirectory()) {
      if (!pathname.endsWith('/')) return res.writeHead(308, { Location: `${pathname}/${search}` }).end()
      file = join(file, 'index.html')
    }
    await send(200, file)
  } catch {
    await send(404, join(root, '404.html')).catch(() => res.writeHead(404).end('not found'))
  }
}).listen(Number(port), '127.0.0.1')
