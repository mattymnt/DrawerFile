import { Highlighter, ImagePlus, MousePointer2, Pencil, Redo2, Signature, Slash, Square, Type, Undo2, ZoomIn, ZoomOut, type LucideIcon } from 'lucide-react'
import { useRef, useState, type MouseEvent } from 'react'
import type { Text } from './text'

export type Mode = 'select' | 'text' | 'highlight' | 'pen' | 'rect' | 'line'

type Props = {
  t: Text
  mode: Mode
  canUndo: boolean
  canRedo: boolean
  zoom: number
  onMode(mode: Mode, withKeyboard: boolean): void
  onImage(): void
  onSignature(): void
  onUndo(): void
  onRedo(): void
  onZoom(by: number): void
}

/** One Tab stop: the arrows move among the buttons. */
export function Toolbar({ t, mode, canUndo, canRedo, zoom, onMode, onImage, onSignature, onUndo, onRedo, onZoom }: Props) {
  const bar = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(0)
  // detail 0: pressed with the keyboard, which has no way to point at the page
  const tool = (m: Mode, Icon: LucideIcon): [string, LucideIcon, (e: MouseEvent) => void, { pressed: boolean; label: boolean }] =>
    [t[m], Icon, (e) => onMode(m, e.detail === 0), { pressed: mode === m, label: true }]
  const buttons: [string, LucideIcon, (e: MouseEvent) => void, { pressed?: boolean; off?: boolean; label?: boolean }?][] = [
    tool('select', MousePointer2),
    tool('text', Type),
    [t.image, ImagePlus, onImage, { label: true }],
    [t.signature, Signature, onSignature, { label: true }],
    tool('highlight', Highlighter),
    tool('pen', Pencil),
    tool('rect', Square),
    tool('line', Slash),
    [t.undo, Undo2, onUndo, { off: !canUndo }],
    [t.redo, Redo2, onRedo, { off: !canRedo }],
    [t.zoomOut, ZoomOut, () => onZoom(-0.25), { off: zoom <= 0.5 }],
    [t.zoomIn, ZoomIn, () => onZoom(0.25), { off: zoom >= 2 }],
  ]
  return (
    <div
      ref={bar}
      role="toolbar"
      aria-label={t.tools}
      className="flex flex-wrap gap-2"
      onKeyDown={(e) => {
        const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
        if (!by) return
        e.preventDefault()
        const next = (current + by + buttons.length) % buttons.length
        setCurrent(next)
        ;(bar.current!.children[next] as HTMLElement).focus()
      }}
    >
      {buttons.map(([name, Icon, act, { pressed, off, label } = {}], i) => (
        // aria-disabled and not disabled: focus must not disappear
        <button
          key={name}
          type="button"
          tabIndex={i === current ? 0 : -1}
          aria-pressed={pressed}
          aria-disabled={off}
          aria-label={name}
          title={name}
          className="btn min-w-11 px-3 aria-disabled:opacity-40 aria-pressed:bg-(--ink) aria-pressed:text-(--bg)"
          onFocus={() => setCurrent(i)}
          onClick={(e) => off || act(e)}
        >
          <Icon size={18} aria-hidden />
          {label && <span className="max-sm:hidden">{name}</span>}
        </button>
      ))}
    </div>
  )
}
