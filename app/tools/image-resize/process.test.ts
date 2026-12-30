import { expect, test } from 'vitest'
import { fitSize } from './process'
import { defaultOptions, type Options } from './Tool'

const fit = (o: Partial<Options>, w = 4000, h = 3000) => fitSize(w, h, { ...defaultOptions, ...o })

test('pixel: una misura basta, con due la foto sta nel riquadro', () => {
  expect(fit({ mode: 'pixels', width: 1000 })).toEqual({ width: 1000, height: 750 })
  expect(fit({ mode: 'pixels', height: 750 })).toEqual({ width: 1000, height: 750 })
  expect(fit({ mode: 'pixels', width: 1000, height: 1000 })).toEqual({ width: 1000, height: 750 })
  expect(fit({ mode: 'pixels' })).toEqual({ width: 4000, height: 3000 })
})
test('percentuale e lato minimo di 1 pixel', () => {
  expect(fit({ percent: 50 })).toEqual({ width: 2000, height: 1500 })
  expect(fit({ percent: 1 }, 30, 4000)).toEqual({ width: 1, height: 40 })
})
test('formato pronto: ritaglio più grande, senza ingrandire', () => {
  expect(fit({ mode: 'ratio' })).toEqual({ width: 3000, height: 3000 })
  expect(fit({ mode: 'ratio', ratio: '16:9' })).toEqual({ width: 4000, height: 2250 })
  expect(fit({ mode: 'ratio', ratio: '9:16' })).toEqual({ width: 1688, height: 3000 })
})
