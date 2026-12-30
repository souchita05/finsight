import { defaultGoal, progress, type Goal } from './goal.ts'
import { expenseTotals } from './expenses.ts'
import { calculate, isFinances, type Finances } from './index.ts'

export function rating(score: number) {
  return score >= 80 ? 'Strong' : score >= 60 ? 'Good' : score >= 40 ? 'Needs Attention' : 'Vulnerable'
}

export const benchmarkMonths = 6

export function assess(input: Partial<Finances> | null) {
  const data = isFinances(input) ? input : null
  const metrics = data && calculate(data)
  const savings = metrics?.savingsRate ?? null
  const flexibility = data && metrics && data.salary > 0 ? metrics.monthlySurplus / data.salary * 100 : null
  const coverage = metrics?.emergencyCoverage ?? null
  const emi = metrics?.emiToIncome ?? null
  const debt = !data ? null : data.debt === 0 ? 0 : data.assets ? data.debt / data.assets : null
  const deficit = !!metrics && metrics.monthlySurplus < 0
  const reasons: string[] = []
  if (!data) reasons.push('Complete the financial inputs and check any custom expenses.')
  else {
    if (savings === null || emi === null) reasons.push('Zero salary makes the income ratios undefined.')
    if (coverage === null) reasons.push('Coverage requires positive essentials or EMI payments.')

  }
  function part(name: string, weight: number, fraction: number | null, rule: string) {
    const points = fraction === null ? null : weight * Math.min(1, Math.max(0, fraction))
    return { name, weight, points, rule }
  }
  const parts = [
    part('Potential Savings Rate', 20, deficit ? 0 : savings === null ? null : savings / 20,
      (savings === null ? '' : savings.toFixed(2) + '%. ') +
      'Points rise evenly from 0% to 20% potential savings. A monthly deficit earns zero.'),
    part('Monthly cash flow flexibility', 10, deficit ? 0 : flexibility === null ? null : flexibility / 10,
      (flexibility === null ? '' : flexibility.toFixed(2) + '%. ') +
      'Unallocated surplus divided by take-home pay. Points rise evenly from 0% to 10%. A deficit earns zero.'),
    part('Emergency fund', 30, coverage === null ? null : coverage / benchmarkMonths,
      (coverage !== null ? coverage.toFixed(2) + ' of ' + benchmarkMonths + ' months. ' : '') +
      'Divide months covered by the fixed six-month benchmark and multiply by 30.'),
    part('EMI share', 25, emi === null ? null : (50 - emi) / 40,
      (emi === null ? '' : emi.toFixed(2) + '%. ') +
      'Full points through 10% of salary, falling evenly to zero at 50%.'),
    part('Debt to assets', 15, !data ? null : debt === null ? 0 : 1 - debt,
      (debt === null ? '' : (debt * 100).toFixed(2) + '%. ') +
      'Full points with no debt, falling evenly to zero at 100%. Positive debt with zero assets earns zero.'),
  ]
  // Absorb floating-point noise at half-point ties before rounding the total.
  const score = parts.some(p => p.points === null) ? null :
    Math.round(parts.reduce((total, p) => total + p.points!, 0) + 100 * Number.EPSILON)
  return { score, parts, reasons, metrics, debt, flexibility }
}

export function insights(data: Finances, health: ReturnType<typeof assess>, money: (amount: number) => string, goal: Goal | null = defaultGoal) {
  const { metrics, debt } = health
  if (!metrics) return []
  const { monthlySurplus: cash, emiToIncome: emi, emergencyCoverage: months } = metrics
  const items: { title: string, text: string, priority: number }[] = []
  function add(title: string, text: string, priority = 0) {
    items.push({ title, text, priority })
  }
  add('Cash flow', cash < 0 ? 'Monthly outflows exceed pay by ' + money(-cash) + '. This is the gap after expenses, EMIs and investments.' :
    cash > 0 ? money(cash) + ' remains each month after expenses, EMIs and investments. ' +
      health.flexibility?.toFixed(1) + '% of pay is unallocated.' :
    'Your monthly cash flow breaks even. No surplus remains for unexpected costs.', cash < 0 ? 5 : cash === 0 ? 1 : 0)

  const burden = data.debt === 0 ? 'No outstanding debt entered.' :
    debt === null ? 'You owe ' + money(data.debt) + ' with no recorded assets.' :
    debt > 1 ? 'Debt exceeds assets by ' + money(-metrics.netWorth) + '.' :
    'Debt equals ' + (debt * 100).toFixed(1) + '% of assets.'
  const payments = emi === null ? 'Monthly EMIs are ' + money(data.emi) + ' with no salary.' :
    'EMIs use ' + emi.toFixed(1) + '% of pay.'
  add('Loans and repayments', burden + ' ' + payments, debt === null || debt >= 1 || (emi ?? 0) >= 50 ? 4 : (emi ?? 0) > 10 ? 1 : 0)

  const totals = expenseTotals(data)
  const { remaining } = progress(data, goal)
  const personal = remaining === null ? 'Personal goal N/A. Check the goal and monthly commitments.' :
    remaining > 0 ? money(remaining) + ' more to reach your personal goal.' : 'Your personal goal is met.'
  const benchmark = months === null ? 'Coverage is undefined, so the score is unavailable.' :
    'Your fund covers ' + months.toFixed(2) + ' months of essentials and EMIs. The score uses ' + benchmarkMonths + ' months.'
  add('Emergency savings', personal + ' ' + benchmark,
    months !== null && months < 1 ? 3 : remaining ? 1 : 0)
  const share = (amount: number) => data.salary ? (amount / data.salary * 100).toFixed(1) + '%' : money(amount)
  add('Income allocation', 'Essentials use ' + share(totals.essential) + ', lifestyle costs ' +
    share(totals.lifestyle) + ' and investments ' + share(data.investments) + (data.salary ? ' of pay.' : ' per month.'))
  return items.sort((a, b) => b.priority - a.priority)
}
