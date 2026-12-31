import { useState } from 'react'
import { t } from '../core/i18n'
import type { Lang } from '../core/types'

/** Before/after on top of each other; the slider is a native range, so it works from the keyboard too. */
export function Compare({ before, after, name, lang }: { before: string; after: string; name: string; lang: Lang }) {
  const [split, setSplit] = useState(50)
  return (
    <figure className="md:col-span-2">
      <div className="relative mx-auto w-fit">
        <img src={before} alt={`${t(lang, 'before')}: ${name}`} className="block max-h-[60vh] max-w-full" />
        <img src={after} alt={`${t(lang, 'after')}: ${name}`} className="absolute inset-0 size-full" style={{ clipPath: `inset(0 0 0 ${split}%)` }} />
        <span aria-hidden className="absolute inset-y-0 w-0.5 bg-white outline outline-black" style={{ left: `${split}%` }} />
      </div>
      <input type="range" min={0} max={100} value={split} aria-label={t(lang, 'compare')} className="block min-h-11 w-full accent-(--ink)" onChange={(e) => setSplit(Number(e.target.value))} />
      <figcaption className="text-sm text-(--muted)">{t(lang, 'compare')} ({name})</figcaption>
    </figure>
  )
}
