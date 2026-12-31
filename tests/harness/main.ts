import { runInWorker } from '../../app/core/runner'
import type { OutputFile } from '../../app/core/types'

async function run(id: string, abortAfter?: number) {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  const controller = new AbortController()
  const stages: string[] = []
  let abortedAt = 0
  if (abortAfter !== undefined) setTimeout(() => { abortedAt = performance.now(); controller.abort() }, abortAfter)
  try {
    const files = [new File(['ciao'], 'a.txt')]
    const out = await runInWorker(worker, id, files, { tag: 'ok' }, { onProgress: (p) => stages.push(p.stage), signal: controller.signal })
    return { stages, names: out.map((f) => f.name), text: await (out[0] as OutputFile).blob.text() }
  } catch (e) {
    const error = e as Error & { code?: string }
    return { stages, error: error.name, code: error.code, ms: performance.now() - abortedAt }
  }
}
Object.assign(window, { run })
