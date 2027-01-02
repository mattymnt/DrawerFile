import type { ComponentType } from 'react'
import type { Lang } from './types'

export type ToolUI = {
  default: ComponentType<{ files: File[]; value: any; onChange(v: any): void; lang: Lang }>
  defaultOptions: unknown
  compare?: boolean // shows the before/after comparison
  reorder?: boolean // file order matters: the list has up and down buttons
  assets?: string[] // big files used (app/core/assets.ts): above 10 MB it asks before downloading them
  unsaved?: (options: any) => boolean // leaving would lose the user's work: ask first
  ownPreview?: boolean // the options already show the file, and apply only to that one
}
const found = import.meta.glob<ToolUI>('../tools/*/Tool.tsx', { eager: true })
export const getToolUI = (id: string): ToolUI => found[`../tools/${id}/Tool.tsx`]
