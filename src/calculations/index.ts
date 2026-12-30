import { expenseTotals, limit, nameError, type Expense } from './expenses.ts'

export const keys = ['salary', 'essential', 'lifestyle', 'emi', 'investments', 'liquid', 'assets', 'debt'] as const
export type Field = typeof keys[number]
export type Finances = Record<Field, number> & { custom?: Expense[] }

// Keep intermediate totals within safe integer precision in paise.
export function validAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 &&
    value <= Number.MAX_SAFE_INTEGER / 500 && Math.round(value * 100) / 100 === value
}

export function isFinances(value: unknown): value is Finances {
  if (!value || typeof value !== 'object') return false
  const input = value as Partial<Finances>
  if (!keys.every(key => validAmount(input[key]))) return false
  const { custom } = input
  if (custom !== undefined) {
    if (!Array.isArray(custom) || custom.length > limit ||
        !custom.every(item => item && typeof item.name === 'string' && validAmount(item.amount) &&
          (item.kind === 'Essential' || item.kind === 'Lifestyle'))) return false
    const names = custom.map(item => item.name)
    if (names.some(name => nameError(name, names))) return false
    const totals = expenseTotals(value as Finances)
    if (!validAmount(totals.essential) || !validAmount(totals.lifestyle)) return false
  }
  return true
}

export function calculate(input: Finances) {
  if (!isFinances(input)) throw new RangeError('Invalid INR amounts')
  const paise = (value: number) => Math.round(value * 100)
  const salary = paise(input.salary)
  const emi = paise(input.emi)
  const investments = paise(input.investments)
  const totals = expenseTotals(input)
  const required = paise(totals.required)
  const expenses = required + paise(totals.lifestyle)
  const remaining = salary - expenses
  const surplus = remaining - investments
  const percent = (amount: number) => salary === 0 ? null : amount / salary * 100
  return {
    totalExpenses: expenses / 100,
    remainingIncome: remaining / 100,
    monthlySurplus: surplus / 100,
    savingsRate: percent(remaining),
    emiToIncome: percent(emi),
    emergencyCoverage: required === 0 ? null : paise(input.liquid) / required,
    netWorth: (paise(input.assets) - paise(input.debt)) / 100,
    investmentRate: percent(investments),
  }
}
