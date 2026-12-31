import { renameTo } from '../../core/download'
import { PdfFile } from '../../core/pdfium'
import { ToolError, type ProcessFn } from '../../core/types'
import type { Options } from './Tool'

const ALLOW_ALL = -4 // every permission bit

async function rewrite(bytes: Uint8Array, password: string, change: (pdf: PdfFile) => boolean) {
  const pdf = await PdfFile.open(bytes, password)
  try {
    if (!change(pdf)) throw new ToolError('unknown')
    return pdf.save()
  } finally {
    pdf.close()
  }
}

// the owner password only guards the permissions, which are all granted: nobody needs to know it
export const addPassword = (bytes: Uint8Array, password: string) =>
  rewrite(bytes, '', (pdf) => pdf.engine.EPDF_SetEncryption(pdf.handle, password, crypto.randomUUID(), ALLOW_ALL))

export const removePassword = (bytes: Uint8Array, password: string) =>
  rewrite(bytes, password, (pdf) => pdf.engine.EPDF_RemoveEncryption(pdf.handle))

const process: ProcessFn<Options> = async ([file], { mode, password }, onProgress) => {
  if (!password) throw new ToolError('password-missing')
  // AES-256 keeps 127 bytes: other readers refuse the file if the password is longer
  if (mode === 'add' && new TextEncoder().encode(password).length > 127) throw new ToolError('password-long')
  onProgress({ stage: 'processing', ratio: null })
  const bytes = new Uint8Array(await file.arrayBuffer())
  const done = await (mode === 'add' ? addPassword : removePassword)(bytes, password)
  return [{ name: renameTo(file.name, 'pdf'), blob: new Blob([done], { type: 'application/pdf' }) }]
}
export default process
