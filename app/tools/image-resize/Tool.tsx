import { Choices } from '../../components/Choices'
import { NumberInput } from '../../components/NumberInput'
import type { Lang } from '../../core/types'

export const ratios = ['1:1', '4:5', '16:9', '9:16'] as const
export type Options = {
  mode: 'pixels' | 'percent' | 'ratio'
  width: number // 0 = calcolata
  height: number // 0 = calcolata
  percent: number
  ratio: (typeof ratios)[number]
}
export const defaultOptions: Options = { mode: 'percent', width: 0, height: 0, percent: 50, ratio: '1:1' }

const text = {
  it: { mode: 'Come', pixels: 'Pixel', percent: 'Percentuale', ratio: 'Formato pronto', width: 'Larghezza', height: 'Altezza', hint: 'Basta una misura. Con entrambe, la foto sta dentro il riquadro senza deformarsi.', crop: 'Ritaglia i bordi e tiene il centro.' },
  en: { mode: 'How', pixels: 'Pixels', percent: 'Percentage', ratio: 'Preset shape', width: 'Width', height: 'Height', hint: 'One side is enough. With both, the photo fits inside the box without stretching.', crop: 'Crops the edges and keeps the centre.' },
}
const field = 'mt-1 block min-h-11 w-full rounded-xl border-2 border-(--line) bg-(--surface) px-3 font-normal'

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  const number = (key: 'width' | 'height' | 'percent', label: string, max: number) => (
    <label className="font-semibold">
      {label}
      <NumberInput inputMode="numeric" min={1} max={max} className={field} value={value[key]} onChange={(v) => onChange({ ...value, [key]: v })} />
    </label>
  )
  return (
    <>
      <Choices name="mode" legend={t.mode} list={['percent', 'pixels', 'ratio'] as const} current={value.mode} label={(v) => t[v]} pick={(mode) => onChange({ ...value, mode })} />
      {value.mode === 'percent' && number('percent', `${t.percent} (%)`, 400)}
      {value.mode === 'pixels' && (
        <div>
          <div className="grid grid-cols-2 gap-3">
            {number('width', `${t.width} (px)`, 20000)}
            {number('height', `${t.height} (px)`, 20000)}
          </div>
          <p className="mt-2 text-sm">{t.hint}</p>
        </div>
      )}
      {value.mode === 'ratio' && (
        <div>
          <Choices name="ratio" legend={t.ratio} list={ratios} current={value.ratio} label={(v) => v} pick={(ratio) => onChange({ ...value, ratio })} />
          <p className="mt-2 text-sm">{t.crop}</p>
        </div>
      )}
    </>
  )
}
