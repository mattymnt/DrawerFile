import { FileIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { runTool } from '../core/runner'
import { defaultOptions, type Options } from '../tools/image-resize/Tool'

/** Riquadro di misura fissa, così la pagina non salta. src assente = in arrivo, vuoto = niente anteprima. */
export function Picture({ src, alt = '', className }: { src?: string; alt?: string; className: string }) {
  const [broken, setBroken] = useState<string>()
  return (
    <span className={`grid flex-none place-items-center overflow-hidden rounded-xl bg-(--hair) ${className}`}>
      {src === '' || (src && src === broken)
        ? <FileIcon size={24} aria-hidden />
        : src && <img src={src} alt={alt} loading="lazy" decoding="async" className="size-full min-h-0 object-contain" onError={() => setBroken(src)} />}
    </span>
  )
}

const small: Options = { ...defaultOptions, mode: 'pixels', width: 640, height: 640 }

/** Anteprima di un file scelto. Quasi nessun browser mostra gli HEIC: con `heic` se ne crea una copia piccola. */
export function Preview({ file, heic, ...box }: { file: File; heic?: boolean; alt?: string; className: string }) {
  return <Picture src={usePreviewSrc(file, heic)} {...box} />
}

/** URL da mostrare: undefined = in arrivo, vuoto = niente anteprima. */
export function usePreviewSrc(file: File, heic?: boolean) {
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    const job = new AbortController()
    let url = ''
    const show = (blob?: Blob) => {
      if (job.signal.aborted) return
      if (blob) url = URL.createObjectURL(blob)
      setSrc(url)
    }
    setSrc(undefined)
    if (/\.hei[cf]$/i.test(file.name)) {
      if (heic) runTool('image-resize', [file], small, { signal: job.signal, onProgress: () => {} }).then(([out]) => show('blob' in out ? out.blob : undefined), () => show())
      else show()
    } else show(!file.type || file.type.startsWith('image/') ? file : undefined)
    return () => { job.abort(); URL.revokeObjectURL(url) }
  }, [file, heic])
  return src
}
