export type Tile = {
  x: number; y: number; w: number; h: number // riquadro dato al modello, margine compreso
  cx: number; cy: number; cw: number; ch: number // parte che resta nel risultato
}

/** Riquadri di lato `size`; `overlap` pixel di margine per lato danno contesto ed evitano le giunture. */
export function tiles(width: number, height: number, size = 256, overlap = 12): Tile[] {
  const core = size - 2 * overlap
  const out: Tile[] = []
  for (let cy = 0; cy < height; cy += core) {
    for (let cx = 0; cx < width; cx += core) {
      const x = Math.max(cx - overlap, 0)
      const y = Math.max(cy - overlap, 0)
      const cw = Math.min(core, width - cx)
      const ch = Math.min(core, height - cy)
      out.push({ x, y, w: Math.min(cx + cw + overlap, width) - x, h: Math.min(cy + ch + overlap, height) - y, cx, cy, cw, ch })
    }
  }
  return out
}
