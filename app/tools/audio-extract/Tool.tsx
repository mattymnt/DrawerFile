import { Choices } from '../../components/Choices'
import type { Lang } from '../../core/types'

export type Options = { format: 'mp3' | 'wav' | 'original' }
export const defaultOptions: Options = { format: 'mp3' }

const text = {
  it: { format: 'Formato', original: 'Originale (senza ricodifica)' },
  en: { format: 'Format', original: 'Original (no re-encoding)' },
}

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  return <Choices name="format" legend={t.format} list={['mp3', 'wav', 'original'] as const} current={value.format} label={(f) => (f === 'original' ? t.original : f.toUpperCase())} pick={(format) => onChange({ format })} />
}
