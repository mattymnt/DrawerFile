import { Trash2 } from 'lucide-react'
import { NumberInput } from '../../components/NumberInput'
import { bounds, resize, type Edit, type Family } from './edits'
import { fontFile, missingLetters } from './fonts'
import type { Text } from './text'

type Props = {
  edit: Edit
  fonts: Map<string, Uint8Array>
  t: Text
  onChange(edit: Edit, tag: string): void
  onMove(dx: number, dy: number, tag: string): void
  onDelete(): void
}

const field = 'block min-h-11 w-full rounded-lg border-2 border-(--line) bg-(--surface) px-3'

export function Properties({ edit, fonts, t, onChange, onMove, onDelete }: Props) {
  const box = bounds(edit)
  const number = (label: string, value: number, set: (v: number) => void) => (
    <label className="font-semibold">
      {label}
      <NumberInput className={field} min={0} value={Math.round(value * 10) / 10} onChange={set} />
    </label>
  )
  const set = (next: Edit, tag: string) => onChange(next, `${tag}-${edit.id}`)
  const font = edit.kind === 'text' ? fonts.get(fontFile(edit)) : undefined
  const missing = edit.kind === 'text' && font ? missingLetters(font, edit.text) : ''
  return (
    <div role="group" aria-label={t.properties} className="grid gap-3">
      {edit.kind === 'text' && (
        <>
          <label className="font-semibold">
            {t.content}
            <textarea id="edit-content" className={`${field} py-2 font-normal`} rows={2} value={edit.text} onChange={(e) => set({ ...edit, text: e.target.value }, 'text')} />
          </label>
          {missing && <p role="alert" className="font-semibold text-(--danger)">{t.missing} {missing}</p>}
        </>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {number(t.x, box.x, (v) => onMove(v - box.x, 0, `x-${edit.id}`))}
        {number(t.y, box.y, (v) => onMove(0, v - box.y, `y-${edit.id}`))}
        {(edit.kind === 'image' || edit.kind === 'highlight' || edit.kind === 'shape') && (
          <>
            {number(t.width, box.w, (w) => set(resize(edit, Math.max(edit.kind === 'shape' ? 0 : 1, w), box.h), 'w'))}
            {number(t.height, box.h, (h) => set(resize(edit, box.w, Math.max(edit.kind === 'shape' ? 0 : 1, h)), 'h'))}
          </>
        )}
        {(edit.kind === 'pen' || edit.kind === 'shape') && number(t.thickness, edit.width, (width) => set({ ...edit, width: Math.min(40, Math.max(0.5, width)) }, 'thickness'))}
        {(edit.kind === 'highlight' || edit.kind === 'pen' || edit.kind === 'shape') && (
          <label className="font-semibold">
            {t.color}
            <input type="color" className={`${field} p-1`} value={edit.color} onChange={(e) => set({ ...edit, color: e.target.value }, 'color')} />
          </label>
        )}
        {edit.kind === 'text' && (
          <>
            {number(t.size, edit.size, (size) => set({ ...edit, size: Math.min(400, Math.max(1, size)) }, 'size'))}
            <label className="font-semibold">
              {t.color}
              <input type="color" className={`${field} p-1`} value={edit.color} onChange={(e) => set({ ...edit, color: e.target.value }, 'color')} />
            </label>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        {edit.kind === 'text' && (
          <>
            <label className="font-semibold">
              {t.font}
              <select className={field} value={edit.family} onChange={(e) => set({ ...edit, family: e.target.value as Family }, 'family')}>
                {(['sans', 'serif', 'mono'] as const).map((f) => <option key={f} value={f}>{t[f]}</option>)}
              </select>
            </label>
            {(['bold', 'italic'] as const).map((key) => (
              <label key={key} className="flex min-h-11 items-center gap-2 font-semibold">
                <input type="checkbox" className="size-5 accent-(--ink)" checked={edit[key]} onChange={(e) => set({ ...edit, [key]: e.target.checked }, key)} />
                {t[key]}
              </label>
            ))}
          </>
        )}
        <button type="button" className="btn ml-auto" onClick={onDelete}><Trash2 size={18} aria-hidden />{t.delete}</button>
      </div>
    </div>
  )
}
