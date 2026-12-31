import type { Lang } from '../../core/types'

// color '' = trasparente
export type Options = { color: string }
export const defaultOptions: Options = { color: '' }
export const assets = ['ort-wasm', 'u2netp']

const text = {
  it: { background: 'Nuovo sfondo', none: 'Trasparente', color: 'Colore', pick: 'Scegli il colore' },
  en: { background: 'New background', none: 'Transparent', color: 'Color', pick: 'Pick the color' },
}

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  return (
    <>
      <fieldset>
        <legend className="mb-2 font-semibold">{text[lang].background}</legend>
        <div className="flex flex-wrap gap-2">
          {([['', text[lang].none], [value.color || '#ffffff', text[lang].color]] as const).map(([color, label]) => (
            <label key={label} className="chip choice flex items-center">
              <input type="radio" name="background" className="sr-only" checked={value.color === color} onChange={() => onChange({ color })} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {value.color && (
        <label className="flex items-center gap-3 font-semibold">
          {text[lang].pick}
          <input type="color" value={value.color} onChange={(e) => onChange({ color: e.target.value })} className="h-11 w-16" />
        </label>
      )}
    </>
  )
}
