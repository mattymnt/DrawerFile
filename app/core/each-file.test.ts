import { expect, test, vi } from 'vitest'
import { eachFile } from './each-file'
import { ToolError } from './types'

const files = [new File(['1'], 'a.png'), new File(['2'], 'b.png')]

const run = (bad: string[], error: Error = new ToolError('unreadable')) => eachFile(files, () => {}, async (file) => {
  if (bad.includes(file.name)) throw error
  return { name: file.name, blob: file }
})

test('un file che fallisce non ferma gli altri e resta al suo posto', async () => {
  expect(await run(['a.png'])).toMatchObject([{ name: 'a.png', error: 'unreadable' }, { name: 'b.png' }])
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  expect(await run(['b.png'], new TypeError('boom'))).toMatchObject([{ name: 'a.png' }, { name: 'b.png', error: 'unknown' }])
  expect(log).toHaveBeenCalled()
})

test('se falliscono tutti è un errore', async () => {
  await expect(run(['a.png', 'b.png'])).rejects.toMatchObject({ code: 'unreadable', file: 'a.png' })
})
