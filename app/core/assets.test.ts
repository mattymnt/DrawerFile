import { beforeEach, expect, test, vi } from 'vitest'
import { splitParts } from '../../scripts/postbuild'
import { assetSize, isCached, loadAsset } from './assets'

const file = Buffer.alloc(20 * 1024 * 1024 + 5, 'prova di un file grande')
const parts = splitParts(file)
const url = (i: number) => `/parts/${parts[i].sha256}`
let server: Map<string, Uint8Array<ArrayBuffer>>
let saved: Map<string, Response>
const download = vi.fn(async (path: string) => {
  const body = server.get(path)
  return body ? new Response(body) : new Response('<html>', { status: 404 })
})

beforeEach(() => {
  server = new Map(parts.map((p, i) => [url(i), new Uint8Array(p.bytes)]))
  saved = new Map()
  download.mockClear()
  vi.stubGlobal('__ASSETS__', { prova: parts.map(({ sha256, size }) => ({ sha256, size })) })
  vi.stubGlobal('fetch', download)
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async (key: string) => saved.get(key)?.clone(),
      put: async (key: string, response: Response) => void saved.set(key, response),
      delete: async (key: string) => saved.delete(key),
    }),
  })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

test('le parti ricomposte sono identiche; la seconda volta non si scarica', async () => {
  const ratios: number[] = []
  expect(assetSize('prova')).toBe(file.length)
  expect(await isCached('prova')).toBe(false)
  const out = await loadAsset('prova', (p) => ratios.push(p.ratio!))
  expect(file.equals(new Uint8Array(out))).toBe(true)
  expect(ratios).toEqual([...ratios].sort((a, b) => a - b))
  expect(ratios.at(-1)).toBe(1)
  expect(await isCached('prova')).toBe(true)
  expect(file.equals(new Uint8Array(await loadAsset('prova', () => {})))).toBe(true)
  expect(download).toHaveBeenCalledTimes(2)
})

test('una parte alterata, corta, lunga o mancante dà download e non entra in cache', async () => {
  const good = server.get(url(1))!
  const altered = good.slice()
  altered[0] ^= 1
  for (const bad of [altered, good.slice(1), new Uint8Array(good.length + 1), undefined]) {
    if (bad) server.set(url(1), bad)
    else server.delete(url(1))
    await expect(loadAsset('prova', () => {})).rejects.toMatchObject({ code: 'download' })
    expect([...saved.keys()]).toEqual([url(0)])
    expect(await isCached('prova')).toBe(false)
  }
})

test('dopo un’interruzione si riparte dalle parti già scaricate', async () => {
  download.mockImplementationOnce(download.getMockImplementation()!).mockRejectedValueOnce(new TypeError('rete'))
  await expect(loadAsset('prova', () => {})).rejects.toMatchObject({ code: 'download' })
  download.mockClear()
  expect(file.equals(new Uint8Array(await loadAsset('prova', () => {})))).toBe(true)
  expect(download.mock.calls.map(([path]) => path)).toEqual([url(1)])
})

test('disco pieno: il file si usa lo stesso, senza salvarlo', async () => {
  vi.stubGlobal('caches', { open: async () => ({ match: async () => undefined, put: async () => { throw new DOMException('', 'QuotaExceededError') } }) })
  expect((await loadAsset('prova', () => {})).byteLength).toBe(file.length)
})
