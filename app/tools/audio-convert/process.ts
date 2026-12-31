import { eachFile } from '../../core/each-file'
import { convertMedia } from '../../core/media'
import type { ProcessFn } from '../../core/types'
import type { Options } from './Tool'

const process: ProcessFn<Options> = (files, { format }, onProgress) =>
  eachFile(files, onProgress, (file) =>
    // with several files the progress is eachFile's: the single file's one would reset it to zero
    convertMedia(file, { format, audio: format === 'mp3' ? { bitrate: 192_000 } : undefined }, files.length > 1 ? () => {} : onProgress))
export default process
