import { eachFile } from '../../core/each-file'
import { convertMedia } from '../../core/media'
import type { ProcessFn } from '../../core/types'
import type { Options } from './Tool'

const process: ProcessFn<Options> = (files, { format }, onProgress) =>
  eachFile(files, onProgress, (file) =>
    // con più file l'avanzamento è quello di eachFile: quello del singolo lo riporterebbe a zero
    convertMedia(file, { format, audio: format === 'mp3' ? { bitrate: 192_000 } : undefined }, files.length > 1 ? () => {} : onProgress))
export default process
