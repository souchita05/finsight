import type { calculate, Finances } from '../calculations'
import Help from './Help'
import { inputs, metrics } from './explanations'
import { inr } from './Charts'

export default function MonthlyCashFlow({ data, results }: {
  data: Finances
  results: ReturnType<typeof calculate>
}) {
  const { totalExpenses, remainingIncome, monthlySurplus } = results
  const rows = [
    ['Monthly take-home income', data.salary, inputs.salary],
    ['Total expenses', totalExpenses, metrics.totalExpenses],
    ['Remaining income after expenses', remainingIncome, metrics.remainingIncome],
    ['Monthly investments', data.investments, inputs.investments],
  ] as const
  return (
    <section className="card" aria-labelledby="cash-flow-title">
      <h2 id="cash-flow-title" className="text-lg font-semibold">Monthly Cash Flow</h2>
      <dl className="mt-3 space-y-2 text-sm">
        {rows.map(([label, value, text]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <dt className="text-slate-300"><Help label={label} text={text} />
              {label === 'Total expenses' && <span className="text-xs text-slate-400"> incl. custom expenses and EMIs</span>}
            </dt>
            <dd className={value < 0 ? 'text-rose-300' : 'font-medium'}>{inr.format(value)}</dd>
          </div>
        ))}
        <div className="flex flex-wrap items-baseline justify-between gap-1 border-t border-slate-700 pt-3 font-semibold">
          <dt><Help label="Unallocated monthly surplus" text={metrics.monthlySurplus} /></dt>
          <dd className={monthlySurplus < 0 ? 'text-rose-300' : 'text-emerald-300'}>{inr.format(monthlySurplus)}</dd>
        </div>
      </dl>
      {monthlySurplus < 0 ?
        <p role="alert" className="mt-3 rounded-lg bg-rose-400/10 p-3 text-sm text-rose-200">
          Monthly deficit of {inr.format(-monthlySurplus)}. Expenses and investments exceed take-home income.
        </p> :
        <p className="mt-2 text-xs text-slate-400">Unallocated money is available to spend or save. FinSight cannot confirm how much you saved.</p>}
    </section>
  )
}
