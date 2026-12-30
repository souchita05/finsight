import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CircleHelp } from 'lucide-react'

export default function Help({ label, text, htmlFor }: { label: string, text: string, htmlFor?: string }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const bubble = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    if (!open) return
    function place() {
      const tip = bubble.current
      const anchor = button.current?.getBoundingClientRect()
      if (!tip || !anchor) return
      const left = Math.min(anchor.left, window.innerWidth - tip.offsetWidth - 12)
      const top = anchor.top > tip.offsetHeight + 12 ? anchor.top - tip.offsetHeight - 4 : anchor.bottom + 4
      tip.style.left = Math.max(12, left) + 'px'
      tip.style.top = Math.max(8, Math.min(top, window.innerHeight - tip.offsetHeight - 8)) + 'px'
    }
    function dismiss(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    window.addEventListener('keydown', dismiss)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('keydown', dismiss)
    }
  }, [open])

  return (
    <span className="inline-flex max-w-full items-center gap-1">
      {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : label}
      <button ref={button} type="button" aria-label={'About ' + label} aria-describedby={open ? id : undefined}
        className="shrink-0 cursor-help rounded-full p-1 text-slate-400 hover:text-emerald-300 focus:text-emerald-300"
        onFocus={() => setOpen(true)} onClick={e => { e.currentTarget.focus(); setOpen(true) }}
        onPointerEnter={e => { if (e.pointerType === 'mouse') setOpen(true) }}
        onPointerLeave={e => { if (e.pointerType === 'mouse' && document.activeElement !== e.currentTarget) setOpen(false) }}
        onBlur={() => setOpen(false)}>
        <CircleHelp size={15} />
      </button>
      {open && createPortal(
        <span ref={bubble} id={id} role="tooltip"
          className="pointer-events-none fixed z-50 w-64 max-w-[calc(100vw-24px)] rounded-lg border border-slate-600 bg-slate-950 p-3 text-xs font-normal leading-5 text-white shadow-lg">{text}</span>,
        document.body)}
    </span>
  )
}
