import { Choices } from '../../components/Choices'
import type { Lang } from '../../core/types'
import Trim from '../video-trim/Tool'

export const MAX_DEFAULT = 15 // seconds taken if the end is not chosen
export type Options = { start: number; end: number | null; width: number; fps: number }
export const defaultOptions: Options = { start: 0, end: null, width: 480, fps: 12 }
export const ownPreview = true

const text = {
  it: { width: 'Larghezza', fps: 'Fotogrammi al secondo', hint: 'La GIF non ha audio e pesa molto: meglio pezzi brevi.' },
  en: { width: 'Width', fps: 'Frames per second', hint: 'A GIF has no sound and gets large: short clips work best.' },
}

export default function ToolOptions({ files, value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  return (
    <>
      <Trim files={files} value={value} onChange={(range) => onChange({ ...value, ...range })} lang={lang} max={MAX_DEFAULT} />
      <Choices name="width" legend={t.width} list={['320', '480', '640']} current={String(value.width)} label={(w) => `${w} px`} pick={(w) => onChange({ ...value, width: Number(w) })} />
      <Choices name="fps" legend={t.fps} list={['8', '12', '15']} current={String(value.fps)} label={(f) => f} pick={(f) => onChange({ ...value, fps: Number(f) })} />
      <p className="text-sm">{t.hint}</p>
    </>
  )
}
