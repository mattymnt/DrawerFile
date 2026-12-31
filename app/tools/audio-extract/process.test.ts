import { expect, test } from 'vitest'
import { containerFor } from './process'

test('the copy of the original goes into the right container', () => {
  expect(['aac', 'mp3', 'opus', 'vorbis', 'flac', 'pcm-s16', 'ac3'].map(containerFor)).toEqual(['m4a', 'mp3', 'ogg', 'ogg', 'flac', 'wav', 'm4a'])
})
