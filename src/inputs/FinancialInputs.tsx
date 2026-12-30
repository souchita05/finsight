import AssetInputs from './AssetInputs'
import Help from '../dashboard/Help'
import { inputs } from '../dashboard/explanations'
import CustomExpenses from './CustomExpenses'
import { flushSync } from 'react-dom'
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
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

export default function FinancialInputs({ fields, invalid, change, reset, assets, mismatch, expenses, data, isDemo, onView }:
  ReturnType<typeof useFinances> & { onView: () => void }) {
  const [focused, setFocused] = useState<Field | null>(null)
  const [attempted, setAttempted] = useState(false)
  return (
    <form className="grid items-start gap-5 lg:grid-cols-2" noValidate onSubmit={event => {
      event.preventDefault()
      if (data) return onView()
      const form = event.currentTarget
      flushSync(() => setAttempted(true))
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    }}>
      {groups.map(([title, rows]) => (
        <section key={title} className="card min-w-0 space-y-3">
          <h2 className="text-lg font-semibold text-emerald-300">{title}</h2>
          {title === 'Current balances' && <AssetInputs state={assets} />}
          {rows.map(([key, label]) => {
            if (assets.mode === 'detailed' && (key === 'assets' || key === 'liquid')) return null
            const error = (invalid.includes(key) && (attempted || fields[key].length > 0)) || (key === 'liquid' && mismatch)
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
                      placeholder="0" value={focused === key || invalid.includes(key) ? raw : amount.format(Number(raw.replace(/[₹,]/g, '')))}
                      onFocus={event => { flushSync(() => setFocused(key)); event.target.select() }}
                      onBlur={() => setFocused(null)}
                      onChange={event => change(key, event.target.value)} />
                  </span>
                </div>
                {error && <p id={key + '-error'} className="mt-1 text-xs text-rose-300">{key === 'liquid' && mismatch ? 'Liquid emergency savings cannot exceed total assets.' : 'Enter a valid amount of ₹0 or more with up to two decimal places.'}</p>}
              </div>
            )
          })}
          {title === 'Monthly cash flow' ?
            <>
              <p className="text-xs leading-5 text-slate-400">Keep EMIs and investments separate from expenses.</p>
              <CustomExpenses {...expenses} />
            </> :
            <p className="text-xs leading-5 text-slate-400">Outstanding debt is the full balance still owed.</p>}
        </section>
      ))}
      <div className="lg:col-span-2">
        {attempted && !data && <p role="alert" className="mb-3 text-rose-200">Check the highlighted amounts. Enter 0 for any required amount that doesn't apply.</p>}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-lg text-sm text-slate-300">
            <p>{isDemo ? 'Demo changes stay here and are discarded on exit.' : 'Viewing your snapshot saves these figures in this browser. Anyone with this profile can access them.'}</p>
            <button type="button" onClick={reset} className="mt-2 cursor-pointer text-emerald-300 hover:underline">{isDemo ? 'Reset to Demo Data' : 'Explore demo instead'}</button>
          </div>
          <button type="submit" className="primary w-full sm:w-auto">View my financial health <ArrowRight size={18} /></button>
        </div>
      </div>
    </form>
  )
}
