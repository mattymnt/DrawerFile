import { Choices } from '../../components/Choices'
import type { Lang } from '../../core/types'

export type Options = { format: 'mp3' | 'wav' | 'flac' | 'ogg' }
export const defaultOptions: Options = { format: 'mp3' }

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  return <Choices name="format" legend={lang === 'it' ? 'Formato' : 'Format'} list={['mp3', 'wav', 'flac', 'ogg'] as const} current={value.format} label={(f) => f.toUpperCase()} pick={(format) => onChange({ format })} />
}
