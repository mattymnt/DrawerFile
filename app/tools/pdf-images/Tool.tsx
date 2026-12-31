import type { Lang } from '../../core/types'

export const defaultOptions = {}

const text = {
  it: 'Ogni immagine del documento, una volta sola: le foto JPG restano identiche, le altre escono in PNG.',
  en: 'Every image in the document, once: JPG photos stay identical, the others come out as PNG.',
}

export default function ToolOptions({ lang }: { files: File[]; value: unknown; onChange(v: unknown): void; lang: Lang }) {
  return <p>{text[lang]}</p>
}
