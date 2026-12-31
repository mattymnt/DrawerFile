import type { Lang } from '../../core/types'

export type Options = { ranges: string }
export const defaultOptions: Options = { ranges: '' }
export const reorder = true

const text = {
  it: { merge: 'I PDF verranno uniti nell’ordine dell’elenco.', ranges: 'Intervalli (facoltativo)', hint: 'Un file per intervallo: per esempio 1-3, 5. Vuoto = un file per pagina. Per unire, scegli più PDF insieme.' },
  en: { merge: 'The PDFs will be merged in the order of the list.', ranges: 'Ranges (optional)', hint: 'One file per range: for example 1-3, 5. Empty = one file per page. To merge, choose several PDFs at once.' },
}

export default function ToolOptions({ files, value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  if (files.length > 1) return <p>{t.merge}</p>
  return (
    <label className="grid gap-1 font-semibold">
      {t.ranges}
      <input type="text" value={value.ranges} onChange={(e) => onChange({ ranges: e.target.value })} className="min-h-11 w-full max-w-60 rounded-xl border-3 border-(--line) bg-(--surface) px-3 tabular-nums" />
      <span className="text-sm font-normal">{t.hint}</span>
    </label>
  )
}
