import type { Lang } from '../../core/types'

export type Options = { pages: string }
export const defaultOptions: Options = { pages: '' }

const text = {
  it: { pages: 'Pagine (facoltativo)', hint: 'Per esempio 1-3, 5. Vuoto = tutte.' },
  en: { pages: 'Pages (optional)', hint: 'For example 1-3, 5. Empty = all.' },
}

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  return (
    <label className="grid gap-1 font-semibold">
      {text[lang].pages}
      <input type="text" value={value.pages} onChange={(e) => onChange({ pages: e.target.value })} className="min-h-11 w-full max-w-60 rounded-xl border-3 border-(--line) bg-(--surface) px-3 tabular-nums" />
      <span className="text-sm font-normal">{text[lang].hint}</span>
    </label>
  )
}
