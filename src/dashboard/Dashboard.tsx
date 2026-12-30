import Help from './Help'
import MonthlyCashFlow from './MonthlyCashFlow'
import { useGoal } from '../inputs/useGoal'

import Health from './Health'
import ScenarioSimulator from '../simulator/ScenarioSimulator'
import { Pencil, ArrowDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { startSession } from '../inputs/session'
import { metrics as metricHelp } from './explanations'
import { calculate } from '../calculations'
import FinancialInputs from '../inputs/FinancialInputs'
import { useFinances } from '../inputs/useFinances'
import { Allocation, AssetAllocation, Balances, inr } from './Charts'
import EmergencyGoal from './EmergencyGoal'

const descriptions = {
  monthlySurplus: 'Unallocated after expenses, EMIs and investments',
  netWorth: 'Total assets less outstanding debt',
  savingsRate: 'Investments plus surplus as a share of pay',
  investmentRate: 'Share of pay invested each month',
  emiToIncome: 'Share of pay used for loan payments',
  emergencyCoverage: 'Months of essentials and EMIs covered',
}
const metrics = [
  ['monthlySurplus', 'Monthly surplus', ''],
  ['netWorth', 'Net worth', ''],
  ['savingsRate', 'Potential Savings Rate', '%'],
  ['investmentRate', 'Investment rate', '%'],
  ['emiToIncome', 'EMI-to-income ratio', '%'],
  ['emergencyCoverage', 'Emergency fund coverage', ' months'],
] as const

export default function Dashboard({ mode, explore }: {
  mode: Parameters<typeof startSession>[0]
  explore: () => void
}) {
  const [session] = useState(() => startSession(mode))
  const form = useFinances(session)
  const { data } = form
  const [editing, setEditing] = useState(mode === 'edit' || !data)
  const personal = useGoal(session.goal, !session.isolated && !editing)
  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('stage-title')?.focus({ preventScroll: true })
  }, [editing])
  const badge = session.isolated && <span className="inline-block rounded-full bg-amber-300/10 px-3 py-1 text-xs text-amber-200">Fictional demo · Changes are temporary</span>
  if (editing || !data) return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 py-8 sm:px-8">
      {badge}
      <div>
        <h1 id="stage-title" tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none">Your financial inputs</h1>
        <p className="mt-2 text-slate-300">Start with a typical month, then add your current balances. Use INR and enter 0 where needed.</p>
      </div>
      <FinancialInputs {...form} reset={() => {
        if (!session.isolated) return explore()
        form.reset()
        personal.reset()
      }} onView={() => { form.save(); setEditing(false) }} />
    </div>
  )
  const results = calculate(data)
  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-8 sm:px-8">
      {badge}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 id="stage-title" tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none sm:text-4xl">Your financial snapshot</h1>
          <p className="mt-2 text-slate-300">Here's where you stand today.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="secondary" onClick={() => setEditing(true)}><Pencil size={16} /> Edit financial inputs</button>
          <a className="primary" href="#plan">Plan your next move <ArrowDown size={16} /></a>
        </div>
      </div>
      {(form.storageError || personal.storageError) && <p role="alert" className="text-amber-200">Browser storage is unavailable. Changes may be lost when you leave.</p>}
      <div aria-live="polite" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {metrics.map(([key, label, suffix]) => {
          const value = results[key]
          return (
            <section className="card flex min-w-0 flex-col gap-2 p-4" key={key}>
              <h2 className="flex min-h-10 justify-between gap-1 text-sm text-slate-300">
                <Help label={label} text={metricHelp[key]} />
              </h2>
              <p className={'wrap-anywhere text-xl font-semibold sm:text-2xl ' +
                ((value ?? 0) < 0 ? 'text-rose-300' : suffix ? '' : 'text-emerald-300')}>
                {value == null ? 'N/A' :
                  suffix ? value.toFixed(2) + suffix : inr.format(value)}
              </p>
              <p className="text-xs leading-5 text-slate-400">{descriptions[key]}</p>
            </section>
          )
        })}
      </div>
      {data.salary === 0 && <p>Income ratios are unavailable with zero salary.</p>}
      <Health data={data} goal={personal.goal} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <Allocation data={data} surplus={results.monthlySurplus} />
          <MonthlyCashFlow data={data} results={results} />
        </div>
        <div className="min-w-0 space-y-5">
          <EmergencyGoal data={data} state={personal} coverage={results.emergencyCoverage} />
          <Balances data={data} />
          {form.assets.mode === 'detailed' && <AssetAllocation detail={form.assets.detail} total={data.assets} />}
        </div>
      </div>
      <ScenarioSimulator goal={personal.goal} current={data} />
    </div>
  )
}
