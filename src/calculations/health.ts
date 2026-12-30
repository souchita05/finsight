import { expenseTotals } from './expenses.ts'
import { calculate, isFinances, type Finances } from './index.ts'

export function rating(score: number) {
  return score >= 80 ? 'Strong' : score >= 60 ? 'Good' : score >= 40 ? 'Needs Attention' : 'Vulnerable'
}

export function validTarget(months: number, monthly: number) {
  return months >= 0.01 && Number.isFinite(months) && Number.isFinite(months * monthly)
}

export function assess(input: Partial<Finances> | null, target: number) {
  const data = isFinances(input) ? input : null
  const metrics = data && calculate(data)
  const savings = metrics?.savingsRate ?? null
  const coverage = metrics?.emergencyCoverage ?? null
  const emi = metrics?.emiToIncome ?? null
  const debt = !data ? null : data.debt === 0 ? 0 : data.assets ? data.debt / data.assets : null
  const goal = data && validTarget(target, expenseTotals(data).required) ? target : null
  const deficit = metrics && metrics.monthlySurplus < 0
  const reasons: string[] = []
  if (!data) reasons.push('Complete the financial inputs and check any custom expenses.')
  else {
    if (savings === null || emi === null) reasons.push('Zero salary makes the income ratios undefined.')
    if (coverage === null) reasons.push('Coverage requires positive essentials or EMI payments.')
    if (debt === null) reasons.push('Debt cannot be compared with zero assets.')
    if (!goal) reasons.push('Enter a valid emergency fund target.')
  }
  function part(name: string, weight: number, fraction: number | null, rule: string) {
    const points = fraction === null ? null : weight * Math.min(1, Math.max(0, fraction))
    return { name, weight, points, rule }
  }
  const parts = [
    part('Savings rate', 30, savings === null ? null : deficit ? 0 : savings / 20,
      (savings === null ? '' : savings.toFixed(2) + '%. ') +
      'Points rise evenly from 0% to 20% savings. A monthly deficit earns zero.'),
    part('Emergency fund', 30, coverage === null || !goal ? null : coverage / goal,
      (coverage !== null && goal ? coverage.toFixed(2) + ' of ' + goal + ' months. ' : '') +
      'Divide months covered by your selected target and multiply by 30.'),
    part('EMI share', 25, emi === null ? null : (50 - emi) / 40,
      (emi === null ? '' : emi.toFixed(2) + '%. ') +
      'Full points through 10% of salary, falling evenly to zero at 50%.'),
    part('Debt to assets', 15, debt === null ? null : 1 - debt,
      (debt === null ? '' : (debt * 100).toFixed(2) + '%. ') +
      'Full points with no debt, falling evenly to zero when debt equals or exceeds assets.'),
  ]
  // Absorb floating-point noise at half-point ties before rounding the total.
  const score = parts.some(p => p.points === null) ? null :
    Math.round(parts.reduce((total, p) => total + p.points!, 0) + 100 * Number.EPSILON)
  return { score, parts, reasons, metrics, debt, goal }
}

export function insights(data: Finances, health: ReturnType<typeof assess>, money: (amount: number) => string) {
  const { metrics, goal, debt } = health
  if (!metrics) return []
  const { monthlySurplus: cash, emiToIncome: emi, emergencyCoverage: months } = metrics
  const items: { title: string, text: string, priority: number }[] = []
  function add(title: string, text: string, priority = 0) {
    items.push({ title, text, priority })
  }
  add('Cash flow', cash < 0 ? 'Monthly outflows exceed pay by ' + money(-cash) + '. Review flexible spending and investment commitments.' :
    cash > 0 ? money(cash) + ' remains each month after expenses, EMIs and investments.' :
    'Your monthly cash flow breaks even. No surplus remains for unexpected costs.', cash < 0 ? 5 : cash === 0 ? 1 : 0)

  const burden = data.debt === 0 ? 'No outstanding debt entered.' :
    debt === null ? 'You owe ' + money(data.debt) + ' with no recorded assets.' :
    debt > 1 ? 'Debt exceeds assets by ' + money(-metrics.netWorth) + '.' :
    'Debt equals ' + (debt * 100).toFixed(1) + '% of assets.'
  const payments = emi === null ? 'Monthly EMIs are ' + money(data.emi) + ' with no salary.' :
    'EMIs use ' + emi.toFixed(1) + '% of pay.'
  add('Debt burden', burden + ' ' + payments, debt === null || debt >= 1 || (emi ?? 0) >= 50 ? 4 : (emi ?? 0) > 10 ? 1 : 0)

  const totals = expenseTotals(data)
  const gap = goal ? Math.round((totals.required * goal - data.liquid) * 100) / 100 : null
  add('Emergency savings', months === null ? 'No essentials or EMIs are recorded, so coverage is undefined.' :
    gap === null ? 'Select a valid target to measure progress.' :
    gap > 0 ? money(gap) + ' more would cover your ' + goal + '-month target.' :
    'Your liquid savings cover the ' + goal + '-month target.', months !== null && gap !== null && gap > 0 ? (months < 1 ? 3 : 1) : 0)

  const share = (amount: number) => data.salary ? (amount / data.salary * 100).toFixed(1) + '%' : money(amount)
  add('Income allocation', 'Essentials use ' + share(totals.essential) + ', lifestyle costs ' +
    share(totals.lifestyle) + ' and investments ' + share(data.investments) + (data.salary ? ' of pay.' : ' per month.'))
  return items.sort((a, b) => b.priority - a.priority)
}
