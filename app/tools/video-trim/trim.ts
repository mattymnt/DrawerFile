export const MIN = 0.1 // seconds: the end is always after the start

export function clampTrim(range: { start: number; end: number }, side: 'start' | 'end', value: number, duration: number) {
  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
  return side === 'start'
    ? { ...range, start: clamp(value, 0, range.end - MIN) }
    : { ...range, end: clamp(value, range.start + MIN, duration) }
}
