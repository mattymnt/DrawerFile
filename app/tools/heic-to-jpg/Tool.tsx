import type { Lang } from '../../core/types'
import { Quality, type Options } from '../image-convert/Tool'

export const defaultOptions: Options = { format: 'jpg', quality: 80 }

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  return <Quality value={value.quality} onChange={(quality) => onChange({ ...value, quality })} lang={lang} />
}
