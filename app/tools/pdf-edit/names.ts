import type { Addition } from './edits'
import type { Text } from './text'

export function nameOf(edit: Addition, t: Text): string {
  if (edit.kind === 'image') return edit.signature ? t.signature : t.image
  if (edit.kind === 'shape') return t[edit.shape]
  if (edit.kind !== 'text') return t[edit.kind]
  const short = edit.text.replaceAll('\n', ' ')
  return `${t.text} «${short.length > 30 ? `${short.slice(0, 30)}…` : short}»`
}
