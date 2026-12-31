import { ArrowLeft, ArrowRight, RotateCw, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { PageThumb } from '../../components/PageThumb'
import { usePdfView } from '../../core/pdf-view'
import type { Lang } from '../../core/types'
import { move, remove, turn, type Options, type PageItem } from './order'

export type { Options }
export const defaultOptions: Options = { pages: null }
export const ownPreview = true

const text = {
  it: { list: 'Pagine', page: 'Pagina', before: 'sposta prima', after: 'sposta dopo', rotate: 'ruota', remove: 'elimina', position: 'posizione', removed: 'eliminata', loading: 'Sto preparando le pagine…' },
  en: { list: 'Pages', page: 'Page', before: 'move earlier', after: 'move later', rotate: 'rotate', remove: 'delete', position: 'position', removed: 'deleted', loading: 'Preparing the pages…' },
}

export default function ToolOptions({ files, value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  const { view, error } = usePdfView(files[0])
  const [said, setSaid] = useState('')
  const list = useRef<HTMLOListElement>(null)
  // the error is shown by the page when the button is pressed
  if (error) return null
  if (!view) return <p role="status">{t.loading}</p>
  const pages: PageItem[] = value.pages ?? Array.from({ length: view.pageCount }, (_, source) => ({ source, turns: 0 }))
  const set = (next: PageItem[]) => onChange({ pages: next })

  return (
    <>
      <ol ref={list} aria-label={t.list} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {pages.map(({ source, turns }, at) => {
          const name = `${t.page} ${source + 1}`
          const button = (label: string, Icon: typeof RotateCw, off: boolean, act: () => void) => (
            // aria-disabled and not disabled: focus must not disappear
            <button type="button" className="btn min-w-11 flex-1 px-0 aria-disabled:opacity-40" aria-label={`${name}: ${label}`} title={label} aria-disabled={off} data-action={label} onClick={() => off || act()}>
              <Icon size={18} aria-hidden />
            </button>
          )
          const moveTo = (to: number) => {
            set(move(pages, at, to))
            setSaid(`${name}: ${t.position} ${to + 1}/${pages.length}`)
          }
          return (
            <li key={source} className="grid min-w-0 content-start gap-2 rounded-xl border border-(--hair) p-2">
              <PageThumb view={view} index={source} turns={turns} />
              <p className="text-center font-semibold tabular-nums">{name}</p>
              <div className="flex flex-wrap gap-1">
                {button(t.before, ArrowLeft, at === 0, () => moveTo(at - 1))}
                {button(t.after, ArrowRight, at === pages.length - 1, () => moveTo(at + 1))}
                {button(t.rotate, RotateCw, false, () => set(turn(pages, at)))}
                {button(t.remove, Trash2, pages.length === 1, () => {
                  flushSync(() => {
                    set(remove(pages, at))
                    setSaid(`${name}: ${t.removed}`)
                  })
                  // the pressed button is gone: the same one of the page now in its place
                  const items = list.current!.children
                  items[Math.min(at, items.length - 1)].querySelector<HTMLElement>(`[data-action="${t.remove}"]`)!.focus()
                })}
              </div>
            </li>
          )
        })}
      </ol>
      <p role="status" className="sr-only">{said}</p>
    </>
  )
}
