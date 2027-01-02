import type { Edit } from './edits'
import type { Text } from './text'

export function nameOf(edit: Edit, t: Text): string {
  if (edit.kind !== 'text') return t.image
  const short = edit.text.replaceAll('\n', ' ')
  return `${t.text} «${short.length > 30 ? `${short.slice(0, 30)}…` : short}»`
}
