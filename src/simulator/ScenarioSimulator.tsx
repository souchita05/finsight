import Help from '../dashboard/Help'
import { projected as projectedHelp, metrics as metricHelp } from '../dashboard/explanations'
import { progress, type Goal } from '../calculations/goal'
import { assess } from '../calculations/health'
import { flushSync } from 'react-dom'
import { useState } from 'react'
import { RotateCcw, GitBranch } from 'lucide-react'
import { validAmount, type Finances } from '../calculations'
import { monthlyFields, presets, project, type MonthlyField, type Preset } from '../calculations/scenario'
import { inr } from '../dashboard/Charts'
import { parseAmount } from '../inputs/useFinances'

const fields = {
  salary: 'Salary', essential: 'Essential expenses', lifestyle: 'Lifestyle expenses',
  emi: 'EMIs', investments: 'Investments',
}
const metrics = [
  ['score', 'Health score', ' pts'],
  ['monthlySurplus', 'Unallocated surplus', ''],
  ['savingsRate', 'Potential Savings Rate', '%'],
  ['flexibility', 'Cash flow flexibility', '%'],
  ['emiToIncome', 'EMI-to-income ratio', '%'],
  ['emergencyCoverage', 'Emergency fund coverage', ' months'],
  ['targetAmount', 'Personal target', ''],
  ['achieved', 'Goal achieved', '%'],
  ['remaining', 'Still needed', ''],
] as const

function format(value: number | null, unit: string) {
  if (value === null) return 'N/A'
  if (unit === ' pts') return value + unit
  return unit ? value.toFixed(2) + unit : inr.format(value)
}

function Comparison({ current, projected, goal }: { goal: Goal | null, current: Finances, projected: Finances | null }) {
  const baseline = assess(current)
  const scenario = assess(projected)
  const before = { ...baseline.metrics!, ...progress(current, goal), score: baseline.score, flexibility: baseline.flexibility }
  const after = projected && { ...scenario.metrics!, ...progress(projected, goal), score: scenario.score, flexibility: scenario.flexibility }
  return (
    <div aria-live="polite" className="min-w-0">
      {after && after.monthlySurplus < 0 &&
        <p role="alert" className="mb-4 rounded-lg border border-rose-400/50 bg-rose-950/60 p-3 font-semibold text-rose-200">
          Projected monthly deficit of {inr.format(-after.monthlySurplus)}. Both potential savings and flexibility earn zero points.
        </p>}
      <div className="grid grid-cols-3 text-right text-xs font-medium uppercase tracking-wider text-slate-400 md:grid-cols-4">
        <span className="hidden text-left md:block">Metric</span>
        <span>Current</span><span>Projected</span><span>Change</span>
      </div>
      {metrics.map(([key, label, unit]) => {
        const a = before[key]
        const b = after?.[key] ?? null
        const delta = a === null || b === null ? null : Number((b - a).toFixed(2))
        const favorable = delta !== null && (key === 'emiToIncome' || key === 'remaining' ? delta < 0 : delta > 0)
        return (
          <div key={key} className="grid grid-cols-3 items-center gap-y-2 border-b border-slate-700/70 py-4 text-right text-sm wrap-anywhere md:grid-cols-4">
            <h3 className="col-span-3 text-left font-medium md:col-span-1"><Help label={label} text={metricHelp[key]} /></h3>
            <span className="text-slate-300">{format(a, unit)}</span>
            <strong>{format(b, unit)}</strong>
            <span className={!delta || key === 'targetAmount' ? 'text-slate-400' : favorable ? 'text-emerald-300' : 'text-rose-300'}>
              {delta === null ? 'N/A' : delta === 0 ? 'Unchanged' :
                (delta > 0 ? 'Up ' : 'Down ') + format(Math.abs(delta), unit === '%' ? ' pp' : unit)}
            </span>
          </div>
        )
      })}
      {baseline.reasons.length > 0 && <p className="text-sm text-amber-200">Current score N/A. {baseline.reasons.join(' ')}</p>}
      {scenario.reasons.length > 0 && <p className="text-sm text-amber-200">Projected score N/A. {projected ? scenario.reasons.join(' ') : 'Complete the five projected amounts.'}</p>}
      <p className="mt-3 text-xs leading-5 text-slate-400">Both scores use six months. {goal && (goal.mode === 'fixed' ? 'The INR goal stays fixed.' : 'Each target follows its monthly commitments.')} pp = percentage points. A lower EMI share leaves more income available. N/A indicates missing inputs or an undefined ratio.</p>
    </div>
  )
}

export default function ScenarioSimulator({ current, goal }: { goal: Goal | null, current: Finances | null }) {
  const [preset, setPreset] = useState<Preset | null>(null)
  const [drafts, setDrafts] = useState<Partial<Record<MonthlyField, string>>>({})
  const [focused, setFocused] = useState<MonthlyField | null>(null)
  function select(next: Preset | null) {
    setPreset(next)
    setDrafts({})
  }
  if (!current) return <p className="card">Complete your financial inputs to compare scenarios.</p>
  const edits = Object.fromEntries(Object.entries(drafts).map(([key, value]) => [key, parseAmount(value)]))
  const projected = project(current, preset, edits)
  const valid = monthlyFields.every(key => validAmount(projected[key]))
  return (
    <section className="card space-y-6" aria-label="Life Decision Simulator">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-semibold"><GitBranch className="text-emerald-300" /> Life Decision Simulator</h2>
        <button type="button" onClick={() => select(null)} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-600 px-3 py-2 text-sm hover:bg-slate-800">
          <RotateCcw size={15} /> Reset scenario
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(presets) as Preset[]).map(name => (
          <button key={name} type="button" aria-pressed={preset === name} onClick={() => select(name)}
            className="cursor-pointer rounded-xl border border-slate-700 bg-[#091426] p-4 text-left hover:border-emerald-400/60 aria-pressed:border-emerald-400 aria-pressed:bg-emerald-400/10">
            <span className="block font-medium">{name}</span>
            <span className="text-xs text-slate-300">{presets[name]}</span>
          </button>
        ))}
      </div>
      <p className="text-sm text-slate-300">Each illustrative preset starts from your current finances and replaces scenario edits. Your saved figures stay unchanged.</p>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_2fr]">
        <fieldset className="min-w-0 space-y-3">
          <legend className="mb-3 text-xs font-semibold uppercase tracking-widest text-emerald-300">Projected monthly amounts</legend>
          {!!current.custom?.length && <p className="text-xs leading-5 text-slate-300">Essential and lifestyle amounts include custom expenses. Edit the combined totals here.</p>}
          {monthlyFields.map(key => {
            const value = projected[key]
            const error = !validAmount(value)
            return (
              <div key={key}>
                <div className="grid grid-cols-2 items-center gap-2 text-sm text-slate-300">
                  <Help label={fields[key]} htmlFor={'projected-' + key} text={projectedHelp[key]} />
                  <input id={'projected-' + key} aria-label={'Projected ' + fields[key]} inputMode="decimal" required aria-invalid={error}
                    className="min-w-0 rounded-lg border border-slate-700 bg-[#091426] p-2 text-right text-base text-white outline-emerald-400 aria-invalid:border-rose-400"
                    value={focused === key || error ? drafts[key] ?? String(value) : inr.format(value)}
                    onFocus={event => {
                      flushSync(() => setFocused(key))
                      event.target.select()
                    }}
                    onBlur={() => setFocused(null)}
                    onChange={event => setDrafts({ ...drafts, [key]: event.target.value })} />
                </div>
                {error && <p className="text-xs text-rose-300">Enter a valid non-negative INR amount with up to two decimal places.</p>}
              </div>
            )
          })}
        </fieldset>
        <Comparison goal={goal} current={current} projected={valid ? projected : null} />
      </div>
    </section>
  )
}
