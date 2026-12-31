import { convertMedia } from '../../core/media'
import type { ProcessFn } from '../../core/types'
import type { Options } from './Tool'

// if the codecs already suit the format, Mediabunny copies without re-encoding
const process: ProcessFn<Options> = async ([file], { format }, onProgress) => [await convertMedia(file, { format }, onProgress)]
export default process
