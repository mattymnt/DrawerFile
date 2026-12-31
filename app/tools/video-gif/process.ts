import { GIFEncoder, applyPalette, quantize } from 'gifenc'
import { ALL_FORMATS, BlobSource, CanvasSink, Input } from 'mediabunny'
import { renameTo } from '../../core/download'
import { ToolError, type ProcessFn } from '../../core/types'
import { MAX_DEFAULT, type Options } from './Tool'

const process: ProcessFn<Options> = async ([file], { start, end, width, fps }, onProgress) => {
  onProgress({ stage: 'reading', ratio: null })
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  try {
    if (!(await input.canRead())) throw new ToolError('unsupported', file.name)
    const track = await input.getPrimaryVideoTrack()
    if (!track) throw new ToolError('unreadable', file.name)
    if (!(await track.canDecode())) throw new ToolError('unsupported', file.name)
    const first = await track.getFirstTimestamp()
    const stop = Math.min(end ?? start + MAX_DEFAULT, await input.computeDuration())
    // shortcut: the GIF is built in memory; with clips of many minutes it may not be enough
    const frames = Math.max(1, Math.round((stop - start) * fps))
    const sink = new CanvasSink(track, { width: Math.min(width, await track.getDisplayWidth()), poolSize: 1 })
    const gif = GIFEncoder()
    let i = 0
    for await (const frame of sink.canvasesAtTimestamps(Array.from({ length: frames }, (_, n) => first + start + n / fps))) {
      onProgress({ stage: 'processing', ratio: i++ / frames })
      if (!frame) continue
      const { width: w, height: h } = frame.canvas
      const { data } = (frame.canvas.getContext('2d') as OffscreenCanvasRenderingContext2D).getImageData(0, 0, w, h)
      const palette = quantize(data, 256)
      gif.writeFrame(applyPalette(data, palette), w, h, { palette, delay: 1000 / fps })
    }
    gif.finish()
    return [{ name: renameTo(file.name, 'gif'), blob: new Blob([gif.bytes()], { type: 'image/gif' }) }]
  } finally {
    input.dispose()
  }
}
export default process
