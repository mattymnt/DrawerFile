export type Lang = 'it' | 'en'
export type Category = 'image' | 'video' | 'audio' | 'pdf'
export type Stage = 'loading' | 'reading' | 'processing' | 'saving'
export type ErrorCode =
  | 'unreadable' | 'unsupported' | 'encrypted' | 'too-large'
  | 'animated' | 'pages' | 'no-space' | 'no-audio' | 'download' | 'target-too-small' | 'unknown'

export class ToolError extends Error {
  constructor(public code: ErrorCode, public file?: string) {
    super(code)
    this.name = 'ToolError'
  }
}

export type Note = 'alreadyOptimized' | 'firstFrame' | 'overTarget'
/** `from`: byte di partenza, se il file nasce da più di uno */
export interface OutputFile { name: string; blob: Blob; note?: Note; from?: number }
export interface FileFailure { name: string; error: ErrorCode }
export type FileResult = OutputFile | FileFailure
export type OnProgress = (p: { stage: Stage; ratio: number | null }) => void
export type ProcessFn<O> = (files: File[], options: O, onProgress: OnProgress) => Promise<FileResult[]>

export interface ToolText {
  slug: string
  title: string
  description: string
  action: string // testo del pulsante di avvio
  steps: [string, string, string]
  faq: { q: string; a: string }[]
  keywords: string[]
}

export interface ToolMeta {
  id: string
  category: Category
  accept: string[] // estensioni minuscole con il punto, es. '.heic'
  multiple: boolean
  text: Record<Lang, ToolText>
}
