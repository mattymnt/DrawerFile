import { useState } from 'react'
import { Choices } from '../../components/Choices'
import type { Lang } from '../../core/types'

export type Options = { mode: 'add' | 'remove'; password: string }
export const defaultOptions: Options = { mode: 'add', password: '' }

const text = {
  it: { mode: 'Cosa fare', add: 'Aggiungi la password', remove: 'Togli la password', password: 'Password', show: 'Mostra' },
  en: { mode: 'What to do', add: 'Add a password', remove: 'Remove the password', password: 'Password', show: 'Show' },
}

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  const [shown, setShown] = useState(false)
  return (
    <>
      <Choices name="mode" legend={t.mode} list={['add', 'remove'] as const} current={value.mode} label={(v) => t[v]} pick={(mode) => onChange({ ...value, mode })} />
      <div className="grid gap-1">
        <label htmlFor="pdf-password" className="font-semibold">{t.password}</label>
        <div className="flex gap-2">
          <input id="pdf-password" type={shown ? 'text' : 'password'} autoComplete="off" value={value.password} onChange={(e) => onChange({ ...value, password: e.target.value })} className="min-h-11 w-full max-w-60 min-w-0 rounded-xl border-3 border-(--line) bg-(--surface) px-3" />
          <button type="button" className="btn" aria-pressed={shown} onClick={() => setShown(!shown)}>{t.show}</button>
        </div>
      </div>
    </>
  )
}
