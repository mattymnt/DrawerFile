export const AUDIO_BITRATE = 128_000
export const MIN_VIDEO_BITRATE = 100_000 // sotto, il video è illeggibile

/** Bit al secondo per il video per stare in `targetBytes`, con il 5% di margine per il contenitore. */
export const bitrateFor = (targetBytes: number, seconds: number, audioBitrate: number) =>
  Math.floor((targetBytes * 8 * 0.95) / seconds - audioBitrate)
