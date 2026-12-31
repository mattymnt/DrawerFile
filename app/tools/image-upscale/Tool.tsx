import type { Lang } from '../../core/types'
import { useGpu } from './engine'

export type Options = { scale: 2 | 4 }
export const defaultOptions: Options = { scale: 2 }
export const assets = [useGpu ? 'ort-webgpu' : 'ort-wasm', 'upscale']

const text = {
  it: { scale: 'Ingrandimento', slow: 'Questo browser non usa la scheda video: può volerci qualche minuto.' },
  en: { scale: 'Scale', slow: 'This browser does not use the graphics card: it may take a few minutes.' },
}

export default function ToolOptions({ value, onChange, lang }: { files: File[]; value: Options; onChange(v: Options): void; lang: Lang }) {
  return (
    <>
      <fieldset>
        <legend className="mb-2 font-semibold">{text[lang].scale}</legend>
        <div className="flex flex-wrap gap-2">
          {([2, 4] as const).map((scale) => (
            <label key={scale} className="chip choice flex items-center">
              <input type="radio" name="scale" className="sr-only" checked={value.scale === scale} onChange={() => onChange({ scale })} />
              {scale}x
            </label>
          ))}
        </div>
      </fieldset>
      {!useGpu && <p className="text-sm">{text[lang].slow}</p>}
    </>
  )
}
