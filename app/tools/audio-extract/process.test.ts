import { expect, test } from 'vitest'
import { containerFor } from './process'

test('la copia dell’originale va nel contenitore giusto', () => {
  expect(['aac', 'mp3', 'opus', 'vorbis', 'flac', 'pcm-s16', 'ac3'].map(containerFor)).toEqual(['m4a', 'mp3', 'ogg', 'ogg', 'flac', 'wav', 'm4a'])
})
