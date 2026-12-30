import { validTarget } from '../calculations/health'
import { inr } from './Charts'

export default function EmergencyGoal({ coverage, monthly, draft, setDraft }: {
  coverage: number | null | undefined
  monthly: number
  draft: string
  setDraft: (value: string) => void
}) {

  const months = Number(draft)
  const valid = validTarget(months, monthly)
  const percent = valid && coverage != null ? coverage / months * 100 : null
  return (
    <section className="card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Emergency fund</h2>
        <label className="flex items-center gap-2 text-sm text-slate-300">
          Illustrative target
          <input type="number" min="0.01" step="any" required value={draft}
            onChange={e => setDraft(e.target.value)} aria-invalid={!valid}
            className="w-20 rounded-lg border border-slate-600 bg-[#091426] px-2 py-1 text-center text-white focus:outline-emerald-400" />
          months
        </label>
      </div>
      {!valid ? <p role="alert" className="mt-3 text-rose-300">Enter a valid target of at least 0.01 months.</p> :
        percent === null ? <p className="mt-3 text-sm text-slate-300">{coverage === null ?
          'Coverage is unavailable with zero essentials and EMIs.' : 'Complete the inputs to see progress.'}</p> :
        <>
          <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-slate-300">
            <span>{coverage?.toFixed(2)} months covered · {inr.format(monthly * months)} target</span>
            <strong className="text-emerald-300">{percent.toFixed(1)}%</strong>
          </div>
          <progress aria-label="Emergency savings goal" max={100} value={Math.min(100, percent)}
            className="mt-3 block h-2.5 w-full overflow-hidden rounded-full accent-emerald-400" />
        </>}
    </section>
  )
}
