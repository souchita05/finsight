import type { Goal } from '../calculations/goal'
import type { Finances } from '../calculations'
import { assess, insights } from '../calculations/health'
import Help from './Help'
import { metrics } from './explanations'
import { inr } from './Charts'

export default function Health({ data, goal }: { data: Finances | null, goal: Goal | null }) {
  const health = assess(data)
  const { score, parts, reasons } = health
  return (
    <section className="card bg-linear-to-br from-[#11283a] to-[#0c172c]">
      {health.metrics && health.metrics.monthlySurplus < 0 &&
        <p role="alert" className="mb-5 rounded-xl border border-rose-400/50 bg-rose-950/60 p-3 font-semibold text-rose-200">
          Monthly deficit · Outflows exceed take-home income by {inr.format(-health.metrics.monthlySurplus)}.
        </p>}
      <div className="grid items-center gap-6 lg:grid-cols-[1fr_3fr]">
        <div className="order-last text-center lg:order-first" aria-live="polite">
          <h2 className="text-lg font-semibold"><Help label="Financial Health Score" text={metrics.score} /></h2>
          <div className="relative mx-auto my-3 size-28 text-emerald-300">
            <svg viewBox="0 0 120 120" aria-hidden="true" className="-rotate-90">
              <circle cx="60" cy="60" r="53" fill="none" stroke="#26394e" strokeWidth="8" />
              {!!score && <circle cx="60" cy="60" r="53" fill="none" stroke="currentColor" strokeWidth="8"
                strokeLinecap="round" pathLength="100" strokeDasharray={score + ' 100'} />}
            </svg>
            <div className="absolute inset-0 grid place-content-center">
              <strong className="text-3xl tracking-tight">{score ?? 'N/A'}</strong>
              {score !== null && <span className="text-sm text-slate-300">out of 100</span>}
            </div>
          </div>
          <p className="text-xs text-slate-400">Illustrative and unvalidated</p>
          {reasons.map(reason => <p key={reason} className="text-sm text-amber-200">{reason}</p>)}
        </div>
        <div>
          <h2 className="mb-4 text-lg font-semibold">What this means for you</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {data ? insights(data, health, inr.format, goal).map(item => (
              <li key={item.title} className="rounded-xl border border-slate-700/60 bg-slate-950/25 p-4">
                <h3 className={'mb-1 text-sm font-semibold ' + (item.priority >= 3 ? 'text-rose-300' :
                  item.priority ? 'text-amber-200' : 'text-emerald-300')}>
                  {item.title}
                </h3>
                <p className="text-sm leading-6 text-slate-300">{item.text}</p>
              </li>
            )) : <li>Insights will appear when your inputs are complete.</li>}
          </ul>
        </div>
      </div>
      <details className="mt-5 border-t border-slate-700 pt-4">
        <summary className="cursor-pointer font-medium text-emerald-300">How your score is calculated</summary>
        <div className="my-4 grid gap-5 text-sm sm:grid-cols-2 xl:grid-cols-5">
          {parts.map(p => (
            <div key={p.name}>
              <h3 className="font-semibold">{p.name} · {p.points?.toFixed(2) ?? 'N/A'} / {p.weight}</h3>
              <p className="mt-1 leading-6 text-slate-300">{p.rule}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-slate-300">Each component stays between zero and its maximum. Only the total is rounded to the nearest integer.</p>

      <p className="mt-3 text-xs leading-5 text-slate-400">Potential savings include investments and unallocated surplus. Flexibility measures just that surplus. These measures overlap, and neither verifies actual savings. Your personal goal does not affect the fixed six-month benchmark. This is neither a credit score nor a professional assessment.</p>
      </details>
    </section>
  )
}
