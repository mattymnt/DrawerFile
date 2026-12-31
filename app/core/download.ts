import { zip } from 'fflate'
import type { Lang, OutputFile } from './types'

export function renameTo(name: string, ext: string): string {
  return `${name.replace(/\.[^./\\]+$/, '')}.${ext}`
}

export function uniqueNames(names: string[]): string[] {
  const used = new Set<string>()
  return names.map((name) => {
    const dot = name.lastIndexOf('.')
    const [base, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, '']
    let candidate = name
    // Windows e macOS non distinguono maiuscole e minuscole
    for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = `${base} (${n})${ext}`
    used.add(candidate.toLowerCase())
    return candidate
  })
}

export async function zipFiles(files: OutputFile[]): Promise<Blob> {
  const names = uniqueNames(files.map((f) => f.name))
  const bytes = await Promise.all(files.map(async (f) => new Uint8Array(await f.blob.arrayBuffer())))
  return new Promise((resolve, reject) =>
    // level 0: immagini e video sono già compressi
    zip(Object.fromEntries(names.map((n, i) => [n, bytes[i]])), { level: 0 }, (error, data) =>
      error ? reject(error) : resolve(new Blob([data as Uint8Array<ArrayBuffer>], { type: 'application/zip' })),
    ),
  )
}

export function formatSize(bytes: number, lang: Lang): string {
  const units = ['B', 'kB', 'MB', 'GB']
  const i = Math.min(units.length - 1, Math.max(0, Math.floor(Math.log10(bytes || 1) / 3)))
  return `${new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(bytes / 1000 ** i)} ${units[i]}`
}
