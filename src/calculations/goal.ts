import { isFinances, validAmount, type Finances } from './index.ts'
import { expenseTotals } from './expenses.ts'

export type Goal = { mode: 'months' | 'fixed', value: number }
export const defaultGoal: Goal = { mode: 'months', value: 6 }
export const goalKey = 'finsight.emergencyGoal.v1'

export function validGoal(goal: Goal | null): goal is Goal {
  return !!goal && (goal.mode === 'months' || goal.mode === 'fixed') &&
    validAmount(goal.value) && goal.value > 0
}

export function readGoal(raw: string | null): Goal {
  try {
    const saved = JSON.parse(raw ?? 'null')
    if (validGoal(saved)) return saved
  } catch { /* Ignore malformed preferences. */ }
  return defaultGoal
}

// Avoid displaying a reached goal when rounding would hide a shortfall.
export function goalPercentage(value: number | null, digits: number) {
  if (value === null) return 'N/A'
  const rounded = value.toFixed(digits)
  if (value < 100 && Number(rounded) === 100) return '<100%'
  if (value > 0 && Number(rounded) === 0) return '<' + (10 ** -digits).toFixed(digits) + '%'
  return rounded + '%'
}

export function progress(input: Finances | null, goal: Goal | null) {
  const unavailable = { targetAmount: null, achieved: null, remaining: null }
  if (!validGoal(goal)) return unavailable
  const data = isFinances(input) ? input : null
  const monthly = data ? expenseTotals(data).required : 0
  const target = goal.mode === 'fixed' ? Math.round(goal.value * 100) :
    Math.round(Math.round(monthly * 100) * Math.round(goal.value * 100) / 100)
  if (!Number.isSafeInteger(target) || target <= 0) return unavailable
  const targetAmount = target / 100
  if (!data) return { ...unavailable, targetAmount }
  const savings = Math.round(data.liquid * 100)
  return {
    targetAmount,
    achieved: savings / target * 100,
    remaining: Math.max(0, target - savings) / 100,
  }
}
