import { Trash2 } from 'lucide-react'
import type { Addition } from './edits'
import { nameOf } from './names'
import type { Text } from './text'

type Props = { edits: Addition[]; selected?: string; t: Text; onPick(edit: Addition): void; onDelete(id: string): void }

/** Every addition, also reachable without pointing at the page. */
export function ObjectList({ edits, selected, t, onPick, onDelete }: Props) {
  return (
    <section aria-labelledby="additions" className="grid gap-2">
      <h2 id="additions" className="!text-lg">{t.objects}</h2>
      {edits.length === 0 ? <p className="text-(--muted)">{t.none}</p> : (
        <ul aria-labelledby="additions" className="grid gap-2">
          {edits.map((edit) => {
            const name = `${nameOf(edit, t)}, ${t.page.toLowerCase()} ${edit.page + 1}`
            return (
              <li key={edit.id} className="flex min-w-0 gap-2">
                <button type="button" aria-current={selected === edit.id} className="btn min-w-0 flex-1 justify-start aria-[current=true]:bg-(--ink) aria-[current=true]:text-(--bg)" onClick={() => onPick(edit)}>
                  <span className="truncate">{name}</span>
                </button>
                <button type="button" className="btn min-w-11 px-0" aria-label={`${t.delete}: ${name}`} onClick={() => onDelete(edit.id)}><Trash2 size={18} aria-hidden /></button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
