import type { ImageFormat } from '../../core/image'
import type { Lang } from '../../core/types'

export type Options = { format: ImageFormat; quality: number }
export const defaultOptions: Options = { format: 'jpg', quality: 80 }

const formats: [ImageFormat, string][] = [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP'], ['avif', 'AVIF']]
const text = { it: { format: 'Formato', quality: 'Qualità' }, en: { format: 'Format', quality: 'Quality' } }

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  return (
    <>
      <fieldset>
        <legend className="mb-2 font-semibold">{text[lang].format}</legend>
        <div className="flex flex-wrap gap-2">
          {formats.map(([id, label]) => (
            <label key={id} className="chip choice flex items-center">
              <input type="radio" name="format" className="sr-only" checked={value.format === id} onChange={() => onChange({ ...value, format: id })} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {value.format !== 'png' && <Quality value={value.quality} onChange={(quality) => onChange({ ...value, quality })} lang={lang} />}
    </>
  )
}

export function Quality({ value, onChange, lang }: { value: number; onChange(v: number): void; lang: Lang }) {
  return (
    <label className="font-semibold">
      {text[lang].quality} <span className="tabular-nums font-normal">{value}</span>
      <input type="range" min={10} max={100} value={value} className="block min-h-11 w-full accent-(--ink)" onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}
