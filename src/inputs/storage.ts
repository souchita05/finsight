import { isFinances, type Finances } from '../calculations/index.ts'

export const storageKey = 'finsight.inputs.v1'

export function readSaved(raw: string | null): Finances | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    return isFinances(value) ? value : null
  } catch {
    return null
  }
}
