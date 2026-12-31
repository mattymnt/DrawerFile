import { Choices } from '../../components/Choices'
import type { Lang } from '../../core/types'
import type { PageSize } from './layout'

export type Options = { size: PageSize; margin: 'none' | 'small' | 'large' }
export const defaultOptions: Options = { size: 'a4', margin: 'small' }
export const reorder = true

const text = {
  it: { size: 'Pagina', a4: 'A4', image: 'Come l’immagine', margin: 'Margini', none: 'Nessuno', small: 'Piccoli', large: 'Grandi' },
  en: { size: 'Page', a4: 'A4', image: 'Same as image', margin: 'Margins', none: 'None', small: 'Small', large: 'Large' },
}

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  const t = text[lang]
  return (
    <>
      <Choices name="size" legend={t.size} list={['a4', 'image'] as const} current={value.size} label={(v) => t[v]} pick={(size) => onChange({ ...value, size })} />
      <Choices name="margin" legend={t.margin} list={['none', 'small', 'large'] as const} current={value.margin} label={(v) => t[v]} pick={(margin) => onChange({ ...value, margin })} />
    </>
  )
}
