import { useId, useState } from 'react'
import { CircleHelp } from 'lucide-react'
export default function Help({ label, text }: { label: string, text: string }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <span className="relative inline-flex items-center gap-1">
      {label}
      <button type="button" aria-label={'About ' + label} aria-describedby={id}
        className="cursor-help rounded-full p-1 text-slate-300 hover:text-emerald-300"
        onFocus={() => setOpen(true)} onClick={e => { e.currentTarget.focus(); setOpen(true) }}
        onPointerEnter={e => { if (e.pointerType === 'mouse') setOpen(true) }} onPointerLeave={e => { if (e.pointerType === 'mouse') setOpen(false) }}
        onBlur={() => setOpen(false)} onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
        <CircleHelp size={15} />
      </button>
      <span id={id} role="tooltip" hidden={!open}
        className="absolute bottom-full left-0 z-20 w-52 rounded-lg border border-slate-600 bg-slate-950 p-3 text-xs font-normal leading-5 text-white shadow-lg">{text}</span>
    </span>
  )
}
