import { convertMedia, mediaFormats, type MediaFormat } from '../../core/media'
import type { ProcessFn } from '../../core/types'
import type { Options } from './Tool'

const process: ProcessFn<Options> = async ([file], { start, end }, onProgress) => {
  const ext = file.name.split('.').pop()!.toLowerCase() as MediaFormat
  const format = mediaFormats.includes(ext) ? ext : 'mp4'
  return [await convertMedia(file, { format, trim: { start, end: end ?? undefined } }, onProgress)]
}
export default process
