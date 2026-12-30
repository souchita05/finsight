export const keys = ['salary', 'essential', 'lifestyle', 'emi', 'investments', 'liquid', 'assets', 'debt'] as const
export type Field = typeof keys[number]
export type Finances = Record<Field, number>

// Keep intermediate totals within safe integer precision in paise.
export function validAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 &&
    value <= Number.MAX_SAFE_INTEGER / 500 && Math.round(value * 100) / 100 === value
}

export function isFinances(value: unknown): value is Finances {
  return !!value && typeof value === 'object' &&
    keys.every(key => validAmount((value as Partial<Finances>)[key]))
}

export function calculate(input: Finances) {
  if (!isFinances(input)) throw new RangeError('Invalid INR amounts')
  const paise = (value: number) => Math.round(value * 100)
  const salary = paise(input.salary)
  const emi = paise(input.emi)
  const investments = paise(input.investments)
  const required = paise(input.essential) + emi
  const surplus = salary - required - paise(input.lifestyle) - investments
  const percent = (amount: number) => salary === 0 ? null : amount / salary * 100
  return {
    monthlySurplus: surplus / 100,
    savingsRate: percent(investments + surplus),
    emiToIncome: percent(emi),
    emergencyCoverage: required === 0 ? null : paise(input.liquid) / required,
    netWorth: (paise(input.assets) - paise(input.debt)) / 100,
    investmentRate: percent(investments),
  }
}
