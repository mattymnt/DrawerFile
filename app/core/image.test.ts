import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { isAnimated } from './image'

const file = (bytes: BlobPart) => new File([bytes], 'x')
const fixture = (name: string) => file(readFileSync(`tests/fixtures/${name}`))
const frame = '\x21\xf9\x04\0\0\0\0\0\x2c'
const gif = (frames: number) => file(Uint8Array.from('GIF89a' + frame.repeat(frames), (c) => c.charCodeAt(0)))

test('riconosce le animazioni dal contenuto', async () => {
  for (const f of [fixture('animata.webp'), fixture('animata.png'), gif(2)]) expect(await isAnimated(f)).toBe(true)
  for (const f of [fixture('trasparente.png'), fixture('ruotata.jpg'), fixture('finta.png'), gif(1), file('')]) expect(await isAnimated(f)).toBe(false)
})
