// Shared video (and later audio) functions with Mediabunny. In pages it must be imported only with import().
import {
  ALL_FORMATS, BlobSource, BufferTarget, Conversion, FlacOutputFormat, getFirstEncodableVideoCodec, Input, MkvOutputFormat, MovOutputFormat, Mp3OutputFormat, Mp4OutputFormat,
  OggOutputFormat, Output, StreamTarget, WavOutputFormat, WebMOutputFormat,
  type ConversionAudioOptions, type ConversionVideoOptions,
} from 'mediabunny'
import { renameTo } from './download'
import { createTempFile, ensureSpace } from './storage'
import { ToolError, type OnProgress, type OutputFile } from './types'

const videoOutputs = {
  mp4: [Mp4OutputFormat, 'video/mp4'],
  webm: [WebMOutputFormat, 'video/webm'],
  mov: [MovOutputFormat, 'video/quicktime'],
  mkv: [MkvOutputFormat, 'video/x-matroska'],
} as const
const audioOutputs = {
  mp3: [Mp3OutputFormat, 'audio/mpeg'],
  wav: [WavOutputFormat, 'audio/wav'],
  flac: [FlacOutputFormat, 'audio/flac'],
  ogg: [OggOutputFormat, 'audio/ogg'],
  m4a: [Mp4OutputFormat, 'audio/mp4'],
} as const
const outputs = { ...videoOutputs, ...audioOutputs }
export type MediaFormat = keyof typeof videoOutputs
export type AudioFormat = keyof typeof audioOutputs
export const mediaFormats = Object.keys(videoOutputs) as MediaFormat[]

// MP3 and FLAC always with our encoders, even if the browser says it has them: WebKit's ones on Linux
// cut off the end of MP3s and make FLACs fail. Loaded only when needed: LAME (LGPL) and libFLAC stay in separate files
const added = new Set<string>()
async function addEncoder(format: string) {
  if (added.has(format)) return
  if (format === 'mp3') (await import('@mediabunny/mp3-encoder')).registerMp3Encoder()
  if (format === 'flac') (await import('@mediabunny/flac-encoder')).registerFlacEncoder()
  added.add(format)
}

const open = (file: File) => new Input({ source: new BlobSource(file), formats: ALL_FORMATS })

export async function inspectMedia(file: File) {
  const input = open(file)
  try {
    if (!(await input.canRead())) throw new ToolError('unsupported', file.name)
    const video = await input.getPrimaryVideoTrack()
    const audio = await input.getPrimaryAudioTrack()
    return {
      duration: await input.computeDuration(),
      width: video ? await video.getDisplayWidth() : undefined,
      height: video ? await video.getDisplayHeight() : undefined,
      hasVideo: !!video,
      hasAudio: !!audio,
      audioCodec: audio ? await audio.getCodec() : null,
      decodable: (!video || (await video.canDecode())) && (!audio || (await audio.canDecode())),
    }
  } finally {
    input.dispose()
  }
}

/** The formats this browser has a video encoder for. */
export async function writableFormats(): Promise<MediaFormat[]> {
  const can = await Promise.all(mediaFormats.map((f) => getFirstEncodableVideoCodec(new outputs[f][0]().getSupportedVideoCodecs())))
  return mediaFormats.filter((_, i) => can[i])
}

export async function convertMedia(
  file: File,
  o: { format: MediaFormat | AudioFormat; video?: ConversionVideoOptions; audio?: ConversionAudioOptions; trim?: { start?: number; end?: number } },
  onProgress: OnProgress,
): Promise<OutputFile> {
  onProgress({ stage: 'reading', ratio: null })
  const input = open(file)
  try {
    if (!(await input.canRead())) throw new ToolError('unsupported', file.name)
    const toAudio = o.format in audioOutputs
    if (toAudio && !(await input.getPrimaryAudioTrack())) throw new ToolError('no-audio', file.name)
    if (!toAudio && !(await input.getPrimaryVideoTrack())) throw new ToolError('unreadable', file.name)
    await addEncoder(o.format)
    await ensureSpace(file.size)
    const [Format, mime] = outputs[o.format]
    const temp = await createTempFile(o.format)
    const target = temp ? new StreamTarget(temp.writable, { chunked: true }) : new BufferTarget()
    const output = new Output({ format: new Format(), target })
    const conversion = await Conversion.init({ input, output, video: toAudio ? { discard: true } : o.video, audio: o.audio, trim: o.trim, showWarnings: false })
    // a main track lost because of the codec: better stop before starting
    const main = [await input.getPrimaryVideoTrack(), await input.getPrimaryAudioTrack()]
    if (!conversion.isValid || conversion.discardedTracks.some((d) => d.reason !== 'discarded_by_user' && main.some((t) => t?.id === d.track.id))) {
      throw new ToolError('unsupported', file.name)
    }
    conversion.onProgress = (ratio) => onProgress({ stage: 'processing', ratio })
    await conversion.execute()
    const result = temp ? await temp.finish() : new Blob([(target as BufferTarget).buffer!])
    return { name: renameTo(file.name, o.format), blob: result.slice(0, result.size, mime) }
  } catch (error) {
    if ((error as Error).name === 'QuotaExceededError') throw new ToolError('no-space', file.name)
    throw error
  } finally {
    input.dispose()
  }
}
