import { afterEach, expect, test, vi } from 'vitest'
import { cleanTempFiles, createTempFile, ensureSpace } from './storage'

afterEach(() => vi.unstubAllGlobals())

test('spazio insufficiente dà no-space', async () => {
  vi.stubGlobal('navigator', { storage: { estimate: async () => ({ quota: 1000, usage: 900 }) } })
  await expect(ensureSpace(200)).rejects.toMatchObject({ code: 'no-space' })
  await expect(ensureSpace(100)).resolves.toBeUndefined()
})

test('senza spazio privato non dà errori: niente da pulire, risultato in memoria', async () => {
  vi.stubGlobal('navigator', { storage: { getDirectory: () => Promise.reject(new Error('no')) } })
  await expect(cleanTempFiles()).resolves.toBeUndefined()
  await expect(createTempFile('mp4')).resolves.toBeNull()
})

test('non cancella il file di una scheda aperta durante la pulizia', async () => {
  const held: { name: string }[] = []
  const removed: string[] = []
  const dir = {
    async *keys() { held.push({ name: 'tmp-nuova' }); yield 'nuova_1.mp4'; yield 'chiusa_1.mp4' },
    removeEntry: async (name: string) => { removed.push(name) },
  }
  vi.stubGlobal('navigator', {
    storage: { getDirectory: async () => ({ getDirectoryHandle: async () => dir }) },
    locks: { query: async () => ({ held: [...held] }) },
  })
  await cleanTempFiles()
  expect(removed).toEqual(['chiusa_1.mp4'])
})
