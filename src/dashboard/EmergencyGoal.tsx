import { useId, useState } from 'react'
import { CircleHelp } from 'lucide-react'
import type { Finances } from '../calculations'
import { expenseTotals } from '../calculations/expenses'
import { progress } from '../calculations/goal'
import type { useGoal } from '../inputs/useGoal'
import { inr } from './Charts'

function Help({ label, text }: { label: string, text: string }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <span className="relative inline-flex items-center gap-1">
      {label}
      <button type="button" aria-label={'About ' + label} aria-describedby={id}
        className="cursor-help rounded-full p-1 text-slate-300 hover:text-emerald-300"
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}
        onBlur={() => setOpen(false)} onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
        <CircleHelp size={15} />
      </button>
      <span id={id} role="tooltip" hidden={!open}
        className="absolute bottom-full left-0 z-20 w-52 rounded-lg border border-slate-600 bg-slate-950 p-3 text-xs font-normal leading-5 text-white shadow-lg">{text}</span>
    </span>
  )
}

export default function EmergencyGoal({ data, coverage, state }: {
  data: Finances | null
  coverage: number | null | undefined
  state: ReturnType<typeof useGoal>
}) {
  const { draft, goal, edit, switchTo, storageError } = state
  const { targetAmount, achieved, remaining } = progress(data, goal)
  const fixed = draft.mode === 'fixed'
  const money = (value: number | null) => value === null ? 'N/A' : inr.format(value)
  return (
    <section className="card space-y-4" aria-label="Emergency fund">
      <h2 className="text-lg font-semibold">Emergency fund</h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Help label="Personal goal" text="Months follow your essential commitments. A fixed rupee goal stays the same when expenses change. Neither changes your score." />
        <div className="flex rounded-lg bg-slate-950/60 p-1">
          {(['months', 'fixed'] as const).map(mode => (
            <button key={mode} type="button" aria-pressed={draft.mode === mode}
              className="cursor-pointer rounded-md px-3 py-2 text-sm text-slate-300 aria-pressed:bg-emerald-400/15 aria-pressed:text-emerald-300"
              onClick={() => switchTo(mode, targetAmount)}>
              {mode === 'months' ? 'Months' : 'Fixed INR'}
            </button>
          ))}
        </div>
      </div>
      <label className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300">
        {fixed ? 'Goal amount (₹)' : 'Goal in months'}
        <input inputMode="decimal" required autoComplete="off" value={draft.text} onChange={e => edit(e.target.value)}
          aria-invalid={!goal} aria-describedby={!goal ? 'goal-error' : undefined}
          className="w-44 max-w-full rounded-lg border border-slate-600 bg-[#091426] px-3 py-2 text-right text-base text-white aria-invalid:border-rose-300" />
      </label>
      {!goal && <p id="goal-error" role="alert" className="text-sm text-rose-300">Last valid goal retained. Enter a positive {fixed ? 'INR amount' : 'number of months'} with up to two decimal places.</p>}
      {storageError && <p className="text-sm text-amber-200">This goal could not be saved locally.</p>}
      {goal && data && targetAmount === null && <p className="text-sm text-amber-200">
        {expenseTotals(data).required === 0 ? 'A months-based goal needs positive monthly commitments.' : 'Choose a duration that produces a target between one paisa and the supported currency limit.'}
      </p>}
      <dl className="space-y-2 text-sm text-slate-300 [&>div]:flex [&>div]:flex-wrap [&>div]:items-center [&>div]:justify-between [&>div]:gap-1 [&_dd]:font-medium [&_dd]:text-white">
        <div><dt><Help label="Liquid emergency savings" text="Cash and savings readily available for emergencies. Enter this balance once in Financial inputs and include it in total assets." /></dt><dd>{money(data?.liquid ?? null)}</dd></div>
        <div><dt>Monthly commitments</dt><dd>{money(data ? expenseTotals(data).required : null)}</dd></div>
        <div><dt><Help label="Emergency coverage" text="Liquid savings divided by monthly essentials, including custom Essential expenses, plus EMIs. Zero commitments make coverage undefined." /></dt><dd>{coverage == null ? 'N/A' : coverage.toFixed(2) + ' months'}</dd></div>
        <div><dt>Personal target</dt><dd>{money(targetAmount)}</dd></div>
        <div><dt>Remaining</dt><dd>{money(remaining)}</dd></div>
      </dl>
      <div aria-live="polite">
        <div className="flex justify-between gap-2 text-sm text-emerald-300">
          <span>{remaining === 0 ? 'Goal reached' : 'Goal achieved'}</span>
          <strong>{achieved === null ? 'N/A' : achieved.toFixed(1) + '%'}</strong>
        </div>
        {achieved !== null && <progress aria-label="Personal emergency goal" max={100} value={Math.min(100, achieved)}
          className="mt-2 block h-2.5 w-full overflow-hidden rounded-full accent-emerald-400" />}
      </div>
      <div className="text-xs text-slate-400">
        <Help label="Scoring benchmark" text="Emergency savings earn up to 30 points at six months of coverage. The same benchmark applies to every scenario." /> · Fixed at six months for illustration.
      </div>
    </section>
  )
}
