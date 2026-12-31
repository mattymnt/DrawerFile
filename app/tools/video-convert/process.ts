import { convertMedia } from '../../core/media'
import type { ProcessFn } from '../../core/types'
import type { Options } from './Tool'

// se i codec vanno già bene per il formato, Mediabunny copia senza ricodificare
const process: ProcessFn<Options> = async ([file], { format }, onProgress) => [await convertMedia(file, { format }, onProgress)]
export default process
