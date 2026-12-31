import type { Lang } from '../../core/types'

// maxKB 0 = nessun limite
export type Options = { quality: number; maxKB: number }
export const defaultOptions: Options = { quality: 75, maxKB: 0 }
export const compare = true

const levels = [[85, 'high'], [75, 'balanced'], [55, 'light']] as const
const text = {
  it: { quality: 'Qualità', high: 'Alta', balanced: 'Equilibrata', light: 'Leggera', png: 'I PNG restano sempre senza perdita.', max: 'Dimensione massima in kB (facoltativa)', auto: 'La qualità viene scelta da sola.' },
  en: { quality: 'Quality', high: 'High', balanced: 'Balanced', light: 'Light', png: 'PNGs are always lossless.', max: 'Maximum size in kB (optional)', auto: 'Quality is chosen automatically.' },
}

export default function ToolOptions({ files, value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  return (
    <>
    <fieldset disabled={value.maxKB > 0} className="disabled:opacity-50">
      <legend className="mb-2 font-semibold">{text[lang].quality}</legend>
      <div className="flex flex-wrap gap-2">
        {levels.map(([quality, id]) => (
          <label key={id} className="chip choice flex items-center">
            <input type="radio" name="quality" className="sr-only" checked={value.quality === quality} onChange={() => onChange({ ...value, quality })} />
            {text[lang][id]}
          </label>
        ))}
      </div>
      {files.some((f) => f.name.toLowerCase().endsWith('.png')) && <p className="mt-2 text-sm">{text[lang].png}</p>}
    </fieldset>
    <label className="grid gap-1 font-semibold">
      {text[lang].max}
      <input type="number" min={1} inputMode="numeric" value={value.maxKB || ''} onChange={(e) => onChange({ ...value, maxKB: Math.max(0, Math.floor(Number(e.target.value))) })} className="min-h-11 w-40 rounded-xl border-3 border-(--line) bg-(--surface) px-3 tabular-nums" />
      {value.maxKB > 0 && <span className="text-sm font-normal">{text[lang].auto}</span>}
    </label>
    </>
  )
}
