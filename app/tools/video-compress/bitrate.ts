export const AUDIO_BITRATE = 128_000
export const MIN_VIDEO_BITRATE = 100_000 // below this the video is unreadable

/** Video bits per second to fit in `targetBytes`, with a 5% margin for the container. */
export const bitrateFor = (targetBytes: number, seconds: number, audioBitrate: number) =>
  Math.floor((targetBytes * 8 * 0.95) / seconds - audioBitrate)
