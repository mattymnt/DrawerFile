import { expect, test } from 'vitest'
import { tiles } from './tiles'

test.each([[1, 1], [232, 232], [233, 500], [1000, 700]])('%i×%i: ogni pixel una volta sola, dentro il riquadro', (w, h) => {
  const seen = new Uint8Array(w * h)
  for (const t of tiles(w, h)) {
    expect(t.w).toBeLessThanOrEqual(256)
    expect(t.h).toBeLessThanOrEqual(256)
    expect(t.x >= 0 && t.y >= 0 && t.x + t.w <= w && t.y + t.h <= h).toBe(true)
    expect(t.x <= t.cx && t.y <= t.cy && t.x + t.w >= t.cx + t.cw && t.y + t.h >= t.cy + t.ch).toBe(true)
    for (let y = t.cy; y < t.cy + t.ch; y++) for (let x = t.cx; x < t.cx + t.cw; x++) seen[y * w + x]++
  }
  expect(seen.every((n) => n === 1)).toBe(true)
})
