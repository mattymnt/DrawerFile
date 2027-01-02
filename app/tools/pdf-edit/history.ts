import type { Edit } from './edits'

export type History = { past: Edit[][]; now: Edit[]; future: Edit[][] }
const STEPS = 100

export const start = (now: Edit[]): History => ({ past: [], now, future: [] })
export const commit = (h: History, next: Edit[]): History => ({ past: [...h.past, h.now].slice(-STEPS), now: next, future: [] })
export const undo = (h: History): History =>
  h.past.length ? { past: h.past.slice(0, -1), now: h.past.at(-1)!, future: [h.now, ...h.future] } : h
export const redo = (h: History): History =>
  h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h
