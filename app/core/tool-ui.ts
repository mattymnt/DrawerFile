import type { ComponentType } from 'react'
import type { Lang } from './types'

export type ToolUI = {
  default: ComponentType<{ files: File[]; value: any; onChange(v: any): void; lang: Lang }>
  defaultOptions: unknown
  compare?: boolean // mostra il confronto prima/dopo
  reorder?: boolean // l'ordine dei file conta: l'elenco ha i pulsanti su e giù
  assets?: string[] // file grandi usati (app/core/assets.ts): oltre 10 MB si chiede prima di scaricarli
  ownPreview?: boolean // le opzioni mostrano già il file, e valgono solo per quello
}
const found = import.meta.glob<ToolUI>('../tools/*/Tool.tsx', { eager: true })
export const getToolUI = (id: string): ToolUI => found[`../tools/${id}/Tool.tsx`]
