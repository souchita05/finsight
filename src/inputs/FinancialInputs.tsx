import AssetInputs from './AssetInputs'
import Help from '../dashboard/Help'
import { inputs } from '../dashboard/explanations'
import CustomExpenses from './CustomExpenses'
import { flushSync } from 'react-dom'
import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { Field } from '../calculations'
import type { useFinances } from './useFinances'

const groups = [
  ['Monthly cash flow', [
    ['salary', 'Monthly take-home salary'],
    ['essential', 'Essential expenses'],
    ['lifestyle', 'Lifestyle expenses'],
    ['emi', 'Monthly EMI payments'],
    ['investments', 'Monthly investments'],
  ]],
  ['Current balances', [
    ['liquid', 'Liquid emergency savings'],
    ['assets', 'Total assets incl. liquid savings'],
    ['debt', 'Total outstanding debt'],
  ]],
] as const

const amount = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export default function FinancialInputs({ fields, invalid, change, reset, assets, mismatch, expenses }: ReturnType<typeof useFinances>) {
  const [focused, setFocused] = useState<Field | null>(null)
  return (
    <form className="card space-y-5" onSubmit={event => event.preventDefault()}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Financial inputs</h2>
        <button type="button" onClick={reset} className="flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-400/30 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-400/10">
          <RotateCcw size={14} /> Reset to Demo Data
        </button>
      </div>
      {groups.map(([title, rows]) => (
        <fieldset key={title} className="min-w-0 space-y-3">
          <legend className="mb-3 text-xs font-semibold uppercase tracking-widest text-emerald-300">{title}</legend>
          {title === 'Current balances' && <AssetInputs state={assets} />}
          {rows.map(([key, label]) => {
            if (assets.mode === 'detailed' && (key === 'assets' || key === 'liquid')) return null
            const error = invalid.includes(key) || (key === 'liquid' && mismatch)
            const raw = fields[key]
            return (
              <div key={key}>
                <div className="grid items-center gap-1 text-sm text-slate-300 sm:grid-cols-[1fr_42%]">
                  <Help label={label} htmlFor={key} text={inputs[key]} />
                  <span className="flex items-center gap-2 rounded-lg border border-slate-700 bg-[#091426] px-3 focus-within:border-emerald-400 has-[input[aria-invalid=true]]:border-rose-400">
                    <span aria-hidden="true" className="text-slate-400">₹</span>
                    <input id={key} name={key} inputMode="decimal" autoComplete="off" required
                      aria-invalid={error} aria-describedby={error ? key + '-error' : undefined}
                      className="w-full min-w-0 py-2 text-right text-base text-white outline-none"
                      value={focused === key || error ? raw : amount.format(Number(raw.replace(/[₹,]/g, '')))}
                      onFocus={event => { flushSync(() => setFocused(key)); event.target.select() }}
                      onBlur={() => setFocused(null)}
                      onChange={event => change(key, event.target.value)} />
                  </span>
                </div>
                {error && <p id={key + '-error'} className="mt-1 text-xs text-rose-300">{key === 'liquid' && mismatch ? 'Liquid emergency savings cannot exceed total assets.' : 'Enter a valid amount of ₹0 or more with up to two decimal places.'}</p>}
              </div>
            )
          })}
        </fieldset>
      ))}
      <CustomExpenses {...expenses} />
      <p className="text-xs leading-5 text-slate-400">Exclude EMIs and investments from expenses. Outstanding debt is the full amount you still owe.</p>

      <p className="text-xs leading-5 text-slate-300">Privacy · FinSight stores valid financial inputs locally in this browser. Anyone using this browser profile can see them. Reset to demo data before leaving a shared device.</p>
    </form>
  )
}
