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

/** `max`: con la fine non ancora scelta, il pezzo dura al più questi secondi. */
export default function ToolOptions({ files, value, onChange, lang, max = Infinity }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang; max?: number }) {
  const t = text[lang]
  const info = useMediaInfo(files[0])
  const video = useRef<HTMLVideoElement>(null)
  const [src, setSrc] = useState('')
  // cifre in corso di scrittura: correggerle a ogni tasto impedirebbe di scrivere "12" con l'inizio a 5
  const [draft, setDraft] = useState<{ side: 'start' | 'end'; text: string }>()
  useEffect(() => {
    const url = URL.createObjectURL(files[0])
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [files])
  const duration = info?.duration ?? 0
  const end = value.end ?? Math.min(duration, value.start + max)

  const set = (side: 'start' | 'end', v: number) => {
    // spostando l'inizio, una fine non scelta lo segue
    const follow = side === 'start' && value.end === null && max < Infinity
    const next = clampTrim({ start: value.start, end: follow ? duration : end }, side, v, duration)
    onChange(follow ? { start: next.start, end: null } : next)
    if (video.current) video.current.currentTime = next[side]
  }
  const type = (side: 'start' | 'end', text: string) => {
    setDraft({ side, text })
    const v = Number(text)
    if (text && (side === 'start' ? v >= 0 && v <= end - MIN : v >= value.start + MIN && v <= duration)) set(side, v)
  }
  const leave = (side: 'start' | 'end') => {
    if (draft?.text) set(side, Number(draft.text))
    setDraft(undefined)
  }
  const field = (side: 'start' | 'end') => {
    const v = round(side === 'start' ? value.start : end)
    return (
      <div className="grid gap-1">
        <label className="font-semibold">
          {t[side]} <span className="font-normal">({t.seconds})</span>
          <input type="number" min={0} max={round(duration)} step={0.1} inputMode="decimal" value={draft?.side === side ? draft.text : v} onChange={(e) => type(side, e.target.value)} onBlur={() => leave(side)} className="mt-1 block min-h-11 w-32 rounded-xl border-3 border-(--line) bg-(--surface) px-3 tabular-nums" />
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
