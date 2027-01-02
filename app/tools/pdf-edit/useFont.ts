import { useEffect, useState } from 'react'
import { fontFile } from './fonts'
import type { Style } from './edits'

const loading = new Map<string, Promise<Uint8Array>>()
/** The same file that is written into the PDF, so the screen shows what gets saved. */
function load(name: string) {
  let bytes = loading.get(name)
  if (!bytes) {
    bytes = fetch(`/pdf-fonts/${name}`).then(async (response) => {
      if (!response.ok) throw new Error(`${name}: ${response.status}`)
      const data = await response.arrayBuffer()
      document.fonts.add(await new FontFace(name.replace('.ttf', ''), data).load())
      return new Uint8Array(data)
    })
    bytes.catch(() => loading.delete(name)) // the next try downloads again
    loading.set(name, bytes)
  }
  return bytes
}
export const family = (style: Style) => `'${fontFile(style).replace('.ttf', '')}', sans-serif`

/** Loads the fonts the texts need; returns their bytes by file name. */
export function useFonts(styles: Style[]): Map<string, Uint8Array> {
  const [fonts, setFonts] = useState(new Map<string, Uint8Array>())
  const names = [...new Set(styles.map(fontFile))].sort().join()
  useEffect(() => {
    for (const name of names.split(',').filter(Boolean)) {
      load(name).then((bytes) => setFonts((now) => (now.has(name) ? now : new Map(now).set(name, bytes))), console.error)
    }
  }, [names])
  return fonts
}
