import { useEffect, useRef } from 'react'
import type { PdfView } from '../core/pdf-view'

const SIDE = 176 // CSS pixels

/** Small PDF page, drawn only when it gets near the screen. `turns` adds quarter turns. */
export function PageThumb({ view, index, turns = 0 }: { view: PdfView; index: number; turns?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current!
    let gone = false
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const { width, height } = view.sizes[index]
      // the worker ends with the file: a page that fails just stays blank
      const bitmap = await view.render(index, (SIDE * devicePixelRatio) / Math.max(width, height)).catch(console.error)
      if (!bitmap || gone) return
      element.width = bitmap.width
      element.height = bitmap.height
      element.getContext('2d')!.drawImage(bitmap, 0, 0)
      bitmap.close()
    }, { rootMargin: '400px' })
    observer.observe(element)
    return () => {
      gone = true
      observer.disconnect()
    }
  }, [view, index])
  const { width, height } = view.sizes[index]
  const scale = SIDE / Math.max(width, height)
  return (
    // square box: the page fits in it whichever way it is turned
    <div className="flex aspect-square w-full items-center justify-center overflow-hidden">
      <canvas ref={canvas} aria-hidden className="max-h-full max-w-full border border-(--hair) bg-white transition-transform motion-reduce:transition-none" style={{ width: width * scale, aspectRatio: `${width} / ${height}`, transform: `rotate(${turns * 90}deg)` }} />
    </div>
  )
}
