import type { Lang } from '../../core/types'

export type Options = { quality: number }
export const defaultOptions: Options = { quality: 75 }
export const compare = true

const levels = [[85, 'high'], [75, 'balanced'], [55, 'light']] as const
const text = {
  it: { quality: 'Qualità', high: 'Alta', balanced: 'Equilibrata', light: 'Leggera', png: 'I PNG restano sempre senza perdita.' },
  en: { quality: 'Quality', high: 'High', balanced: 'Balanced', light: 'Light', png: 'PNGs are always lossless.' },
}

export default function ToolOptions({ files, value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{text[lang].quality}</legend>
      <div className="flex flex-wrap gap-2">
        {levels.map(([quality, id]) => (
          <label key={id} className="chip choice flex items-center">
            <input type="radio" name="quality" className="sr-only" checked={value.quality === quality} onChange={() => onChange({ quality })} />
            {text[lang][id]}
          </label>
        ))}
      </div>
      {files.some((f) => f.name.toLowerCase().endsWith('.png')) && <p className="mt-2 text-sm">{text[lang].png}</p>}
    </fieldset>
  )
}
