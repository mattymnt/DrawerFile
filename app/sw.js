// Service worker: scripts/postbuild.ts replaces __BUILD__ and writes it to build/client/sw.js.
// Pages and code are saved right away; engines (.wasm and heavy files) only after first use.
const { version, shell, engines } = __BUILD__
const SHELL = `shell-${version}`
const ENGINES = 'engines'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(shell.map((url) => new Request(url, { cache: 'reload' })))))
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // the previous version is kept too: another tab may still have it open
    const shells = (await caches.keys()).filter((key) => key.startsWith('shell-') && key !== SHELL)
    await Promise.all(shells.slice(0, -1).map((key) => caches.delete(key)))
    const cache = await caches.open(ENGINES)
    for (const request of await cache.keys()) {
      if (!engines.includes(new URL(request.url).pathname)) await cache.delete(request)
    }
    await self.clients.claim()
  })())
})

// only when the user presses "Update"
self.addEventListener('message', (event) => { if (event.data === 'update') self.skipWaiting() })

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  // big file parts are checked and saved by app/core/assets.ts
  if (url.pathname.startsWith('/parts/')) return
  event.respondWith(request.mode === 'navigate' ? openPage(request, url) : openFile(request, url))
})

async function openPage(request, url) {
  const cache = await caches.open(SHELL)
  // /it/privacy counts as /it/privacy/, but /licenses.txt stays as is
  return (await cache.match(url.pathname)) ?? (await cache.match(`${url.pathname}/`)) ?? fetch(request)
}

async function openFile(request, url) {
  const saved = await caches.match(url.pathname)
  if (saved) return saved
  const response = await fetch(request)
  if (response.ok && engines.includes(url.pathname)) {
    const copy = response.clone()
    // disk full: go on without saving
    caches.open(ENGINES).then((cache) => cache.put(url.pathname, copy)).catch(() => {})
  }
  return response
}
