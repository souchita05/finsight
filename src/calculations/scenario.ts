import { expenseTotals } from './expenses.ts'
import type { Finances } from './index'

export const monthlyFields = ['salary', 'essential', 'lifestyle', 'emi', 'investments'] as const
export type MonthlyField = typeof monthlyFields[number]
export const presets = {
  'Career Switch': 'Salary +20%',
  Relocation: 'Essentials and lifestyle +20%',
  'Increased Investments': 'Investments +25%',
  'Temporary Income Loss': 'Salary set to zero',
}
export type Preset = keyof typeof presets

export function project(current: Finances, preset: Preset | null, edits: Partial<Record<MonthlyField, number>> = {}) {
  // Scenario fields represent all expenses, including named categories.
  const { essential, lifestyle } = expenseTotals(current)
  const projected = { ...current, essential, lifestyle }
  delete projected.custom
  const increase = (amount: number, percent: number) =>
    Math.round(Math.round(amount * 100) * (100 + percent) / 100) / 100
  switch (preset) {
    case 'Career Switch':
      projected.salary = increase(current.salary, 20)
      break
    case 'Relocation':
      projected.essential = increase(essential, 20)
      projected.lifestyle = increase(lifestyle, 20)
      break
    case 'Increased Investments':
      projected.investments = increase(current.investments, 25)
      break
    case 'Temporary Income Loss':
      projected.salary = 0
  }
  for (const key of monthlyFields) projected[key] = edits[key] ?? projected[key]
  return projected
}
