// Motori e modelli troppo grandi per un file solo: scripts/postbuild.ts li pubblica a parti in /parts/<sha256>.
// Qui si scaricano, si controllano e si salvano per l'uso offline (stessa cache dei motori del service worker).
import { ToolError, type OnProgress } from './types'

/** Scritto da vite.config.ts durante la build. */
declare const __ASSETS__: Record<string, { sha256: string; size: number }[]>

const urlOf = (part: { sha256: string }) => `/parts/${part.sha256}`
// se il browser nega la cache si scarica ogni volta
const openCache = () => caches.open('engines').catch(() => undefined)

export const assetSize = (id: string) => __ASSETS__[id].reduce((sum, part) => sum + part.size, 0)

export async function isCached(id: string): Promise<boolean> {
  const cache = await openCache()
  const saved = await Promise.all(__ASSETS__[id].map((part) => cache?.match(urlOf(part))))
  return saved.every(Boolean)
}

export async function loadAsset(id: string, onProgress: OnProgress): Promise<ArrayBuffer> {
  const bytes = new Uint8Array(assetSize(id))
  const cache = await openCache()
  let offset = 0
  for (const { sha256, size } of __ASSETS__[id]) {
    const url = urlOf({ sha256 })
    const part = bytes.subarray(offset, offset + size)
    const saved = await cache?.match(url)
    try {
      // no-store: una parte alterata non deve tornare dalla cache HTTP al tentativo dopo
      const response = saved ?? await fetch(url, { cache: 'no-store' })
      if (!response.ok) throw new Error(`${url}: ${response.status}`)
      const reader = response.body!.getReader()
      for (let read = 0, chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
        part.set(chunk.value, read)
        read += chunk.value.length
        onProgress({ stage: 'loading', ratio: (offset + read) / bytes.length })
      }
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', part))
      if (Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('') !== sha256) throw new Error(`${url}: contenuto alterato`)
    } catch (error) {
      console.error(error)
      if (saved) await cache!.delete(url)
      throw new ToolError('download')
    }
    // disco pieno: si continua senza salvare
    if (!saved) await cache?.put(url, new Response(part)).catch(() => {})
    offset += size
  }
  return bytes.buffer
}
