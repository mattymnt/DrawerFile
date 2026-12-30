import { serveTools } from './serve-worker'
import type { ProcessFn } from './types'

const found = import.meta.glob<ProcessFn<any>>('../tools/*/process.ts', { import: 'default' })
serveTools(Object.fromEntries(Object.entries(found).map(([path, load]) => [path.split('/').at(-2)!, load])))
