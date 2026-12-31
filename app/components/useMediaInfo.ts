import { useEffect, useState } from 'react'

export type MediaInfo = { duration: number; hasAudio: boolean }

/** File duration and tracks, for the options. undefined until known (or if the file can't be read: starting will say so). */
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
