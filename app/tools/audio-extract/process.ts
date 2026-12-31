import { convertMedia, inspectMedia, type AudioFormat } from '../../core/media'
import { ToolError, type ProcessFn } from '../../core/types'
import type { Options } from './Tool'

/** The container that takes the track as it is. */
export const containerFor = (codec: string): AudioFormat =>
  codec === 'mp3' || codec === 'flac' ? codec : codec === 'opus' || codec === 'vorbis' ? 'ogg' : codec.startsWith('pcm') ? 'wav' : 'm4a'

const process: ProcessFn<Options> = async ([file], { format }, onProgress) => {
  if (format !== 'original') return [await convertMedia(file, { format, audio: format === 'mp3' ? { bitrate: 192_000 } : undefined }, onProgress)]
  const { audioCodec } = await inspectMedia(file)
  if (!audioCodec) throw new ToolError('no-audio', file.name)
  return [await convertMedia(file, { format: containerFor(audioCodec) }, onProgress)]
}
export default process
