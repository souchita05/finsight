import Help from './Help'
import MonthlyCashFlow from './MonthlyCashFlow'
import { useGoal } from '../inputs/useGoal'

import Health from './Health'
import ScenarioSimulator from '../simulator/ScenarioSimulator'
import { ChartNoAxesCombined, Wallet, Shield, PiggyBank, Landmark, TrendingUp, CreditCard } from 'lucide-react'
import { calculate } from '../calculations'
import FinancialInputs from '../inputs/FinancialInputs'
import { useFinances } from '../inputs/useFinances'
import { Allocation, AssetAllocation, Balances, inr } from './Charts'
import EmergencyGoal from './EmergencyGoal'

const descriptions = {
  monthlySurplus: 'Left after expenses, EMIs and investments',
  netWorth: 'Total assets less outstanding debt',
  savingsRate: 'Investments plus surplus as a share of pay',
  investmentRate: 'Share of pay invested each month',
  emiToIncome: 'Share of pay used for loan payments',
  emergencyCoverage: 'Months of essentials and EMIs covered',
}
const metrics = [
  ['monthlySurplus', 'Unallocated surplus', Wallet, ''],
  ['netWorth', 'Net worth', Landmark, ''],
  ['savingsRate', 'Potential Savings Rate', PiggyBank, '%'],
  ['investmentRate', 'Investment rate', TrendingUp, '%'],
  ['emiToIncome', 'EMI-to-income ratio', CreditCard, '%'],
  ['emergencyCoverage', 'Emergency fund coverage', Shield, ' months'],
] as const

export default function Dashboard() {
  const personal = useGoal()

  const form = useFinances()
  const { data } = form
  const results = data && calculate(data)
  return (
    <main className="mx-auto max-w-[1440px] space-y-5 px-4 pb-12 sm:px-8">
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-800 py-5">
        <ChartNoAxesCombined className="rounded-xl bg-emerald-400 p-2 text-slate-950" size={40} />
        <span className="text-2xl font-bold tracking-tight">FinSight</span>
        <span className="ml-auto rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300" role="status">
          {!data ? 'Fix inputs to save' : form.storageError || personal.storageError ? 'Local storage unavailable' :
            form.isDemo ? 'Fictional demo inputs' : 'Saved in this browser'}
        </span>
      </header>
      <h1 className="text-3xl font-semibold tracking-tight">Financial overview</h1>
      <Health data={data} goal={personal.goal} />
      <div aria-live="polite" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {metrics.map(([key, label, Icon, suffix]) => {
          const value = results?.[key]
          return (
            <section className="card flex min-w-0 flex-col gap-2 p-4" key={key}>
              <h2 className="flex min-h-10 justify-between gap-1 text-sm text-slate-300">
                {key === 'savingsRate' ?
                  <Help label={label} text="(Monthly investments + unallocated surplus) ÷ take-home income × 100. This estimates how much could be saved, including investments. Actual savings may differ. With zero income the rate is unavailable." /> :
                  <>{label}<Icon size={18} className="shrink-0 text-emerald-300" /></>}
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
      {!data && <p role="alert">Correct the highlighted inputs to update your overview.</p>}
      {data && data.salary === 0 && <p>Income ratios are unavailable with zero salary.</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(405px,0.8fr)_1.2fr]">
        <FinancialInputs {...form} reset={() => { form.reset(); personal.reset() }} />
        <div className="min-w-0 space-y-4">
          {data && results && (
            <>
              <Allocation data={data} surplus={results.monthlySurplus} />
              <MonthlyCashFlow data={data} results={results} />
              <Balances data={data} />
              {form.assets.mode === 'detailed' && <AssetAllocation detail={form.assets.detail} total={data.assets} />}
            </>
          )}
          <EmergencyGoal data={data} state={personal} coverage={results?.emergencyCoverage} />
        </div>
      </div>
      <ScenarioSimulator goal={personal.goal} current={data} />
    </main>
  )
}
