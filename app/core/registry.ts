import type { Lang, ToolMeta } from './types'
import { langs } from './i18n'

const found = import.meta.glob<ToolMeta>('../tools/*/meta.ts', { eager: true, import: 'default' })
export const tools: ToolMeta[] = Object.values(found)

export function assertUnique(list: ToolMeta[]): void {
  const seen = new Set<string>()
  for (const tool of list) {
    for (const key of [`id:${tool.id}`, ...langs.map((l) => `${l}:${tool.text[l].slug}`)]) {
      if (seen.has(key)) throw new Error(`Duplicate tool: ${key}`)
      seen.add(key)
    }
  }
}

/** Most used first (`top`), then by title. */
export const sortTools = (list: ToolMeta[], lang: Lang): ToolMeta[] =>
  [...list].sort((a, b) => (a.top ?? Infinity) - (b.top ?? Infinity) || a.text[lang].title.localeCompare(b.text[lang].title, lang) || 0)

export const getTool = (lang: Lang, slug: string): ToolMeta | undefined =>
  tools.find((tool) => tool.text[lang].slug === slug)

export const toolPaths = (): string[] => tools.flatMap((tool) => langs.map((l) => `/${l}/${tool.text[l].slug}`))

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function searchTools(lang: Lang, query: string, list: ToolMeta[]): ToolMeta[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  return list.filter((tool) => {
    const { title, description, keywords } = tool.text[lang]
    const haystack = plain([title, description, ...keywords, ...tool.accept].join(' '))
    return words.every((w) => haystack.includes(w))
  })
}

export const accepts = (tool: ToolMeta, file: Pick<File, 'name'>) => tool.accept.some((ext) => file.name.toLowerCase().endsWith(ext))

export function toolsForFiles(files: Pick<File, 'name'>[], list: ToolMeta[]): ToolMeta[] {
  return list.filter(
    (tool) =>
      (tool.multiple || files.length === 1) &&
      files.every((f) => accepts(tool, f)),
  )
}
