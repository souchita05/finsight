import { validAmount, type Finances } from './index.ts'

export const categories = [
  ['bank', 'Bank savings and cash', 'Current cash and bank balances. Only the accessible amount you set aside below counts toward emergency coverage.', '#34d399'],
  ['deposits', 'Fixed deposits', 'Current deposit value. Include only the portion available for emergencies in the separate allocation below.', '#60a5fa'],
  ['market', 'Stocks and mutual funds', 'Current portfolio value, including unrealised gains or losses. Counts toward assets only.', '#c084fc'],
  ['epf', 'EPF', 'Current Employees’ Provident Fund balance. Counted as a retirement asset, excluded from emergency savings.', '#fbbf24'],
  ['ppf', 'PPF', 'Current Public Provident Fund balance. Counted as a long-term asset, excluded from emergency savings.', '#fb7185'],
  ['gold', 'Gold and jewellery', 'Estimated current resale value. Included in assets only, without assuming immediate access to cash.', '#fb923c'],
  ['property', 'Property', 'Current value of your share before loans. Enter the outstanding loan under debt so it is deducted once. Assets only.', '#22d3ee'],
  ['other', 'Other assets', 'Current value of assets not listed above. Only earmark the part you can access for emergencies.', '#a3e635'],
] as const

export type Asset = typeof categories[number][0]
export type Accessible = 'bank' | 'deposits' | 'other'
export function accessible(key: Asset): key is Accessible {
  return key === 'bank' || key === 'deposits' || key === 'other'
}
export type Mode = 'quick' | 'detailed'
export type Breakdown<T = number> = {
  balances: Partial<Record<Asset, T>>
  emergency: Partial<Record<Accessible, T>>
}

export function assetTotals(detail: Breakdown) {
  let assets = 0
  let liquid = 0
  const errors: Partial<Record<Asset, string>> = {}
  for (const [key] of categories) {
    const balance = detail.balances[key] ?? 0
    const allocation = accessible(key) ? detail.emergency[key] ?? 0 : 0
    if (!validAmount(balance) || !validAmount(allocation)) {
      errors[key] = 'Use non-negative INR amounts with up to two decimals.'
    } else if (allocation > balance) {
      errors[key] = 'Emergency amount exceeds this balance.'
    } else {
      assets += Math.round(balance * 100)
      liquid += Math.round(allocation * 100)
    }
  }
  const overflow = !validAmount(assets / 100)
  const totals = overflow || Object.keys(errors).length ? null :
    { assets: assets / 100, liquid: liquid / 100 }
  return { totals, errors, overflow }
}

export function activeFinances(quick: Finances, mode: Mode, detail: Breakdown) {
  if (mode === 'quick') return quick.liquid <= quick.assets ? quick : null
  const { totals } = assetTotals(detail)
  return totals && { ...quick, ...totals }
}
