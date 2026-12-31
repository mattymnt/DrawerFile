import { useEffect, useState } from 'react'

export type MediaInfo = { duration: number; hasAudio: boolean }

/** Durata e tracce del file, per le opzioni. undefined finché non si sanno (o se il file non si legge: lo dirà l'avvio). */
export function useMediaInfo(file: File) {
  const [info, setInfo] = useState<MediaInfo>()
  useEffect(() => {
    let current = true
    setInfo(undefined)
    import('../core/media').then((m) => m.inspectMedia(file)).then((i) => current && setInfo(i), console.error)
    return () => { current = false }
  }, [file])
  return info
}
