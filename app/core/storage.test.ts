import { afterEach, expect, test, vi } from 'vitest'
import { ensureSpace } from './storage'

afterEach(() => vi.unstubAllGlobals())

test('spazio insufficiente dà no-space', async () => {
  vi.stubGlobal('navigator', { storage: { estimate: async () => ({ quota: 1000, usage: 900 }) } })
  await expect(ensureSpace(200)).rejects.toMatchObject({ code: 'no-space' })
  await expect(ensureSpace(100)).resolves.toBeUndefined()
})
