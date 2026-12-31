import { Upload } from 'lucide-react'
import { useRef, useState } from 'react'

export function DropZone({ label, hint, accept, multiple, compact, onFiles, children }: {
  label: string; hint: string; accept?: string[]; multiple: boolean; compact?: boolean; onFiles(files: File[]): void; children?: React.ReactNode
}) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const take = (list: FileList | null) => list?.length && onFiles(multiple ? [...list] : [list[0]])
  return (
    <div
      className={`drop flex flex-col items-center gap-3 text-center ${compact ? 'p-5 sm:flex-row sm:justify-center sm:gap-5' : 'p-6 sm:p-10'}`}
      data-over={over}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false) }}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}
    >
      <Upload size={40} strokeWidth={2} aria-hidden />
      <button type="button" className="btn btn-solid text-lg" onClick={() => input.current?.click()}>{label}</button>
      <p>{hint}</p>
      <input ref={input} type="file" hidden accept={accept?.join(',')} multiple={multiple} onChange={(e) => { take(e.target.files); e.target.value = '' }} />
      {children}
    </div>
  )
}
