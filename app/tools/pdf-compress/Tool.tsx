import { Choices } from '../../components/Choices'
import type { Lang } from '../../core/types'
import type { Level } from './plan'

export type Options = { level: Level }
export const defaultOptions: Options = { level: 'medium' }

const text = {
  it: { level: 'Quanto comprimere', light: 'Poco', medium: 'Medio', strong: 'Molto', hint: { light: 'Immagini quasi come le originali.', medium: 'Un buon equilibrio per leggere e stampare in casa.', strong: 'Il file più piccolo: le immagini perdono dettaglio.' } },
  en: { level: 'How much to compress', light: 'Light', medium: 'Medium', strong: 'Strong', hint: { light: 'Images close to the originals.', medium: 'A good balance for reading and home printing.', strong: 'The smallest file: images lose detail.' } },
}

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  return (
    <div className="grid gap-2">
      <Choices name="level" legend={t.level} list={['light', 'medium', 'strong'] as const} current={value.level} label={(v) => t[v]} pick={(level) => onChange({ level })} />
      <p className="text-sm">{t.hint[value.level]}</p>
    </div>
  )
}
