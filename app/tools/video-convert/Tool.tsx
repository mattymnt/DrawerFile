import { useEffect, useState } from 'react'
import { Choices } from '../../components/Choices'
import type { MediaFormat } from '../../core/media'
import type { Lang } from '../../core/types'

export type Options = { format: MediaFormat }
export const defaultOptions: Options = { format: 'mp4' }

const all: MediaFormat[] = ['mp4', 'webm', 'mov', 'mkv']
const labels: Record<MediaFormat, string> = { mp4: 'MP4', webm: 'WebM', mov: 'MOV', mkv: 'MKV' }

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const [list, setList] = useState(all)
  useEffect(() => {
    import('../../core/media').then((m) => m.writableFormats()).then(setList, console.error)
  }, [])
  return <Choices name="format" legend={lang === 'it' ? 'Formato' : 'Format'} list={list} current={value.format} label={(f) => labels[f]} pick={(format) => onChange({ format })} />
}
