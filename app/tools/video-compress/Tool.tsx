import { Choices } from '../../components/Choices'
import { NumberInput } from '../../components/NumberInput'
import { useMediaInfo } from '../../components/useMediaInfo'
import type { Lang } from '../../core/types'
import { AUDIO_BITRATE, bitrateFor, MIN_VIDEO_BITRATE } from './bitrate'

// targetMB 0 = vale il livello di qualità
export type Options = { level: 'high' | 'balanced' | 'light'; targetMB: number }
export const defaultOptions: Options = { level: 'balanced', targetMB: 0 }

const levels = ['high', 'balanced', 'light'] as const
const text = {
  it: { quality: 'Qualità', high: 'Alta', balanced: 'Equilibrata', light: 'Leggera', max: 'Dimensione massima in MB (facoltativa)', auto: 'La qualità viene scelta da sola.', small: 'Troppo piccola per un video così lungo.' },
  en: { quality: 'Quality', high: 'High', balanced: 'Balanced', light: 'Light', max: 'Maximum size in MB (optional)', auto: 'Quality is chosen automatically.', small: 'Too small for a video this long.' },
}

export default function ToolOptions({ files, value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  const info = useMediaInfo(files[0])
  const max = value.targetMB * 1_000_000
  const tooSmall = max > 0 && max < files[0].size && info && bitrateFor(max, info.duration, info.hasAudio ? AUDIO_BITRATE : 0) < MIN_VIDEO_BITRATE
  return (
    <>
      <div className={value.targetMB ? 'opacity-50' : ''}>
        <Choices name="level" legend={t.quality} list={levels} current={value.level} label={(v) => t[v]} pick={(level) => onChange({ level, targetMB: 0 })} />
      </div>
      <label className="grid gap-1 font-semibold">
        {t.max}
        <NumberInput min={0} step="any" inputMode="decimal" value={value.targetMB} onChange={(targetMB) => onChange({ ...value, targetMB })} className="min-h-11 w-40 rounded-xl border-3 border-(--line) bg-(--surface) px-3 tabular-nums" />
        <span role="status" className={`text-sm font-normal ${tooSmall ? 'text-(--danger)' : ''}`}>{tooSmall ? t.small : value.targetMB ? t.auto : ''}</span>
      </label>
    </>
  )
}
