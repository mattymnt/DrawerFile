import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { isAnimated, p3ToSrgb } from './image'

const file = (bytes: BlobPart) => new File([bytes], 'x')
const fixture = (name: string) => file(readFileSync(`tests/fixtures/${name}`))
const frame = '\x21\xf9\x04\0\0\0\0\0\x2c'
const gif = (frames: number) => file(Uint8Array.from('GIF89a' + frame.repeat(frames), (c) => c.charCodeAt(0)))

test('detects animations from the content', async () => {
  for (const f of [fixture('animata.webp'), fixture('animata.png'), gif(2)]) expect(await isAnimated(f)).toBe(true)
  for (const f of [fixture('trasparente.png'), fixture('ruotata.jpg'), fixture('finta.png'), gif(1), file('')]) expect(await isAnimated(f)).toBe(false)
})

test('Display P3 to sRGB: colors converted, grays and transparency unchanged', () => {
  const px = Uint8ClampedArray.of(200, 60, 60, 255, 90, 20, 240, 255, 230, 180, 150, 255, 128, 128, 128, 7, 0, 0, 0, 0, 255, 255, 255, 255, 0, 255, 0, 255)
  p3ToSrgb(px)
  // values from Edge's native conversion
  const expected = [217, 42, 52, 255, 99, 10, 250, 255, 239, 178, 145, 255, 128, 128, 128, 7, 0, 0, 0, 0, 255, 255, 255, 255, 0, 255, 0, 255]
  expected.forEach((v, i) => expect(Math.abs(px[i] - v), `byte ${i}: ${px[i]}`).toBeLessThanOrEqual(1))
})
