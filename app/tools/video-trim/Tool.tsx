import { useEffect, useRef, useState } from 'react'
import { useMediaInfo } from '../../components/useMediaInfo'
import type { Lang } from '../../core/types'
import { clampTrim, MIN } from './trim'

export type Options = { start: number; end: number | null } // end null = fino alla fine
export const defaultOptions: Options = { start: 0, end: null }
export const ownPreview = true

const text = {
  it: { start: 'Inizio', end: 'Fine', seconds: 'secondi', length: 'Durata del pezzo', video: 'Anteprima del video', loading: 'Leggo il video…' },
  en: { start: 'Start', end: 'End', seconds: 'seconds', length: 'Length of the clip', video: 'Video preview', loading: 'Reading the video…' },
}
const round = (v: number) => Math.round(v * 10) / 10

export default function ToolOptions({ files, value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  const info = useMediaInfo(files[0])
  const video = useRef<HTMLVideoElement>(null)
  const [src, setSrc] = useState('')
  useEffect(() => {
    const url = URL.createObjectURL(files[0])
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [files])
  const duration = info?.duration ?? 0
  const end = value.end ?? duration

  const set = (side: 'start' | 'end', v: number) => {
    const next = clampTrim({ start: value.start, end }, side, v, duration)
    onChange(next)
    if (video.current) video.current.currentTime = next[side]
  }
  const field = (side: 'start' | 'end') => {
    const v = round(side === 'start' ? value.start : end)
    return (
      <div className="grid gap-1">
        <label className="font-semibold">
          {t[side]} <span className="font-normal">({t.seconds})</span>
          <input type="number" min={0} max={round(duration)} step={0.1} inputMode="decimal" value={v} onChange={(e) => e.target.value !== '' && set(side, Number(e.target.value))} className="mt-1 block min-h-11 w-32 rounded-xl border-3 border-(--line) bg-(--surface) px-3 tabular-nums" />
        </label>
        <input type="range" aria-label={`${t[side]}, ${t.seconds}`} min={0} max={duration} step={MIN} value={v} onChange={(e) => set(side, Number(e.target.value))} className="block min-h-11 w-full accent-(--ink)" />
      </div>
    )
  }

  return (
    <>
      {/* senza sottotitoli: è il video dell'utente */}
      <video ref={video} src={src || undefined} controls playsInline preload="metadata" aria-label={t.video} className="mx-auto max-h-[50vh] max-w-full rounded-xl" />
      {info ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">{field('start')}{field('end')}</div>
          <p className="tabular-nums">{t.length}: {round(end - value.start)} {t.seconds}</p>
        </>
      ) : <p role="status">{t.loading}</p>}
    </>
  )
}
