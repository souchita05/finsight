import type { Finances } from './index'

export type Expense = {
  name: string
  amount: number
  kind: 'Essential' | 'Lifestyle'
}
export const limit = 3
export const nameLimit = 32

export function nameError(name: string, names: string[]) {
  const normalized = name.trim().toLowerCase()
  if (!normalized || name.trim().length > nameLimit) return 'Enter a name of 1–32 characters.'
  if (['essential', 'essentials', 'lifestyle', 'emi', 'emis', 'investments', 'surplus'].includes(normalized) ||
      names.filter(n => n.trim().toLowerCase() === normalized).length > 1)
    return 'Choose a distinct category name.'
  return ''
}

export function removeExpense<T>(items: T[], index: number) {
  return items.filter((_, i) => i !== index)
}

// Keep each named item separate for the chart, but aggregate once for calculations.
export function expenseTotals(data: Finances) {
  let essential = Math.round(data.essential * 100)
  let lifestyle = Math.round(data.lifestyle * 100)
  for (const item of data.custom ?? []) {
    const amount = Math.round(item.amount * 100)
    if (item.kind === 'Essential') essential += amount
    else lifestyle += amount
  }
  return {
    essential: essential / 100,
    lifestyle: lifestyle / 100,
    required: (essential + Math.round(data.emi * 100)) / 100,
  }
}
