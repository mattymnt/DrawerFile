import { unzipSync } from 'fflate'
import { expect, test } from 'vitest'
import { formatSize, renameTo, uniqueNames, zipFiles } from './download'

test('repeated names are not overwritten', () => {
  expect(uniqueNames(['a.png', 'a.png', 'a.png'])).toEqual(['a.png', 'a (2).png', 'a (3).png'])
  expect(uniqueNames(['a', 'a', 'b'])).toEqual(['a', 'a (2)', 'b'])
  expect(uniqueNames(['a.png', 'A.png'])).toEqual(['a.png', 'A (2).png'])
  expect(uniqueNames(['a.png', 'a (2).png', 'a.png'])).toEqual(['a.png', 'a (2).png', 'a (3).png'])
})

test('the ZIP contains all files', async () => {
  const zip = await zipFiles([{ name: 'a.txt', blob: new Blob(['1']) }, { name: 'a.txt', blob: new Blob(['2']) }])
  expect(Object.keys(unzipSync(new Uint8Array(await zip.arrayBuffer())))).toEqual(['a.txt', 'a (2).txt'])
})

test('only the last extension changes', () => {
  expect(renameTo('foto.vacanza.heic', 'jpg')).toBe('foto.vacanza.jpg')
  expect(renameTo('senza', 'png')).toBe('senza.png')
})

test('readable sizes', () => {
  expect(formatSize(900, 'it')).toBe('900 B')
  expect(formatSize(3_400_000, 'it')).toBe('3,4 MB')
  expect(formatSize(3_400_000, 'en')).toBe('3.4 MB')
})
