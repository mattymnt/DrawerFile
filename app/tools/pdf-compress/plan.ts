export const levels = { light: { dpi: 200, quality: 85 }, medium: { dpi: 150, quality: 75 }, strong: { dpi: 96, quality: 60 } } as const
export type Level = keyof typeof levels

type Size = { width: number; height: number }
const TINY = 32 // pixels

/** Pixels the image needs at `dpi` where it is shown (in points); null = leave the image as it is. */
export function target(px: Size, shown: Size, dpi: number): Size | null {
  if (Math.min(px.width, px.height) < TINY) return null
  const scale = Math.min(1, Math.max((shown.width / 72) * dpi / px.width, (shown.height / 72) * dpi / px.height))
  return { width: Math.round(px.width * scale), height: Math.round(px.height * scale) }
}
