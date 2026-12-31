import { convertMedia, inspectMedia } from '../../core/media'
import { ToolError, type OutputFile, type ProcessFn } from '../../core/types'
import { AUDIO_BITRATE, bitrateFor, MIN_VIDEO_BITRATE } from './bitrate'
import type { Options } from './Tool'

const process: ProcessFn<Options> = async ([file], { level, targetMB }, onProgress) => {
  const original: OutputFile = { name: file.name, blob: file, note: 'alreadyOptimized' }
  const encode = async (bitrate: number | Awaited<ReturnType<typeof qualityOf>>) =>
    convertMedia(file, { format: 'mp4', video: { bitrate, forceTranscode: true }, audio: { bitrate: AUDIO_BITRATE, forceTranscode: true } }, onProgress)

  if (!targetMB) {
    const out = await encode(await qualityOf(level))
    return [out.blob.size < file.size ? out : original]
  }
  const max = targetMB * 1_000_000
  if (file.size <= max) return [original]
  const { duration, hasAudio } = await inspectMedia(file)
  let bitrate = bitrateFor(max, duration, hasAudio ? AUDIO_BITRATE : 0)
  if (bitrate < MIN_VIDEO_BITRATE) throw new ToolError('target-too-small', file.name)
  let out = await encode(bitrate)
  // i codificatori non rispettano il bitrate al byte: un secondo giro corretto
  if (out.blob.size > max) {
    bitrate = Math.floor(bitrate * (max / out.blob.size) * 0.9)
    out = await encode(bitrate)
  }
  return [out.blob.size > max ? { ...out, note: 'overTarget' } : out]
}

async function qualityOf(level: Options['level']) {
  const m = await import('mediabunny')
  return { high: m.QUALITY_HIGH, balanced: m.QUALITY_MEDIUM, light: m.QUALITY_LOW }[level]
}
export default process
