import { expect, test, vi } from 'vitest'
import { eachFile } from './each-file'
import { ToolError } from './types'

const files = [new File(['1'], 'a.png'), new File(['2'], 'b.png')]

test('l’errore dice quale file non va', async () => {
  const fail = (error: Error) => eachFile(files, () => {}, async (file) => {
    if (file.name === 'b.png') throw error
    return { name: file.name, blob: file }
  })
  await expect(fail(new ToolError('unreadable'))).rejects.toMatchObject({ code: 'unreadable', file: 'b.png' })
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  await expect(fail(new TypeError('boom'))).rejects.toMatchObject({ code: 'unknown', file: 'b.png' })
  expect(log).toHaveBeenCalled()
})
