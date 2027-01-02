export type Lang = 'it' | 'en'
export type Category = 'image' | 'video' | 'audio' | 'pdf'
export type Stage = 'loading' | 'reading' | 'processing' | 'saving'
export type ErrorCode =
  | 'unreadable' | 'unsupported' | 'encrypted' | 'too-large'
  | 'animated' | 'pages' | 'no-space' | 'no-audio' | 'download' | 'target-too-small' | 'unknown'
  | 'password-missing' | 'password-wrong' | 'no-images' | 'no-text' | 'letters' | 'redaction' | 'one-file' | 'no-qr-text' | 'password-long' | 'protected'

export class ToolError extends Error {
  constructor(public code: ErrorCode, public file?: string) {
    super(code)
    this.name = 'ToolError'
  }
}

export type Note = 'alreadyOptimized' | 'firstFrame' | 'overTarget' | 'pageAsImage' | 'nothingToShrink' | 'protectedKept'
/** `from`: starting bytes, if the file comes from more than one */
export interface OutputFile { name: string; blob: Blob; note?: Note; from?: number }
export interface FileFailure { name: string; error: ErrorCode }
export type FileResult = OutputFile | FileFailure
export type OnProgress = (p: { stage: Stage; ratio: number | null }) => void
export type ProcessFn<O> = (files: File[], options: O, onProgress: OnProgress) => Promise<FileResult[]>

export interface ToolText {
  slug: string
  title: string
  seoTitle: string // what people search for: page title, without the site name
  description: string
  action: string // text of the start button
  steps: [string, string, string]
  faq: { q: string; a: string }[]
  keywords: string[]
}

export interface ToolMeta {
  id: string
  category: Category
  accept: string[] // lowercase extensions with the dot, e.g. '.heic'
  multiple: boolean
  top?: number // order among the most used of its category, from 1
  text: Record<Lang, ToolText>
}
