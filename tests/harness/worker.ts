import { serveTools } from '../../app/core/serve-worker'
import { ToolError, type ProcessFn } from '../../app/core/types'

const echo: ProcessFn<{ tag: string }> = async (files, options, onProgress) => {
  onProgress({ stage: 'reading', ratio: 0 })
  onProgress({ stage: 'processing', ratio: 0.5 })
  onProgress({ stage: 'saving', ratio: 1 })
  return files.map((f) => ({ name: `${options.tag}-${f.name}`, blob: f }))
}

serveTools({
  echo: async () => echo,
  unreadable: async () => async () => { throw new ToolError('unreadable') },
  crash: async () => async () => { throw new TypeError('boom') },
  forever: async () => () => { for (;;); },
})
