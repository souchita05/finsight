import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate } from '../src/calculations/index.ts'
import { demo } from '../src/dashboard/sample.ts'

test('exact fictional INR inputs and all six metrics', () => {
  const data = {
    salary: 95000, essential: 30000, lifestyle: 12000, emi: 8000,
    investments: 20000, liquid: 160000, assets: 800000, debt: 300000,
  }
  assert.deepEqual(demo, data)
  assert.deepEqual(calculate(data), {
    totalExpenses: 50000, remainingIncome: 45000, monthlySurplus: 25000, savingsRate: 45000 / 95000 * 100,
    emiToIncome: 8000 / 95000 * 100, emergencyCoverage: 160000 / 38000,
    netWorth: 500000, investmentRate: 20000 / 95000 * 100,
  })
})

test('zero income', () => {
  const r = calculate({ ...demo, salary: 0 })
  assert.equal(r.monthlySurplus, -70000)
  assert.deepEqual([r.savingsRate, r.emiToIncome, r.investmentRate], [null, null, null])
})

test('zero coverage denominator', () => {
  assert.equal(calculate({ ...demo, essential: 0, emi: 0 }).emergencyCoverage, null)
})

test('negative surplus, savings rate and net worth', () => {
  const r = calculate({ ...demo, salary: 40000, debt: 900000 })
  assert.equal(r.monthlySurplus, -30000)
  assert.equal(r.savingsRate, -25)
  assert.equal(r.netWorth, -100000)
})

test('paise are preserved', () => {
  assert.equal(calculate({ ...demo, salary: 70000.01 }).monthlySurplus, 0.01)
})

test('reject invalid amounts in every field', () => {
  for (const key of Object.keys(demo)) {
    for (const value of [-1, NaN, Infinity, undefined, '', 0.001, 1e20]) {
      assert.throws(() => calculate({ ...demo, [key]: value }), RangeError)
    }
  }
})

import { project } from '../src/calculations/scenario.ts'

test('scenario baseline and reset match actual finances without sharing state', () => {
  const actual = Object.freeze({ ...demo })
  const edited = project(actual, 'Career Switch', { salary: 140000, emi: 5000 })
  assert.equal(calculate(edited).monthlySurplus, 73000)
  assert.deepEqual(project(actual, null), demo)
  assert.notEqual(project(actual, null), actual)
  assert.deepEqual(actual, demo)
})

test('presets use current values and preserve emergency savings', () => {
  assert.equal(project({ ...demo, salary: 50000 }, 'Career Switch').salary, 60000)
  const moved = calculate(project(demo, 'Relocation'))
  assert.equal(moved.monthlySurplus, 16600)
  assert.equal(moved.emergencyCoverage, 160000 / 44000)
  const invested = calculate(project(demo, 'Increased Investments'))
  assert.equal(invested.monthlySurplus, 20000)
  assert.equal(invested.savingsRate, calculate(demo).savingsRate)
})

test('temporary zero income preserves outflows and leaves ratios unavailable', () => {
  const r = calculate(project(demo, 'Temporary Income Loss'))
  assert.equal(r.monthlySurplus, -70000)
  assert.equal(r.savingsRate, null)
  assert.equal(r.emiToIncome, null)
  assert.equal(r.emergencyCoverage, calculate(demo).emergencyCoverage)
})

test('independent overrides can produce a negative surplus and a negative savings rate', () => {
  const r = calculate(project(demo, 'Relocation', {
    salary: 50000, essential: 40000, lifestyle: 10000, emi: 10000, investments: 5000,
  }))
  assert.equal(r.monthlySurplus, -15000)
  assert.equal(r.savingsRate, -20)
  assert.equal(r.emiToIncome, 20)
  assert.equal(r.emergencyCoverage, 3.2)
})

import { assess, rating, insights } from '../src/calculations/health.ts'

const health = (patch = {}) => assess({ ...demo, ...patch })
const points = patch => health(patch).parts.map(p => p.points)

test('round only the final score and share the target with projections', () => {
  assert.equal(health().score, 85)
  assert.equal(health().parts[2].points, 30 * (160000 / 38000 / 6))
  assert.equal(assess(project(demo, 'Relocation')).score, 83)
  assert.equal(health({ debt: 0, assets: 0, liquid: 240000 }).score, 100)
  assert.equal(health({ salary: 1000, liquid: 0, debt: 900000 }).score, 0)
})

test('all classification boundaries', () => {
  assert.deepEqual([0,39,40,59,60,79,80,100].map(rating), [
    'Vulnerable','Vulnerable','Needs Attention','Needs Attention','Good','Good','Strong','Strong'])
})

test('savings interpolation, cap and negative surplus override', () => {
  const base = { salary: 100000, investments: 0 }
  for (const [essential, expected] of [[80000,0],[70000,10],[60000,20],[50000,20]]) {
    assert.equal(points({ ...base, essential })[0], expected)
  }
  const deficit = health({ investments: 50000 })
  assert.ok(deficit.metrics.savingsRate > 20)
  assert.equal(deficit.parts[0].points, 0)
})

test('emergency and EMI thresholds', () => {
  for (const [liquid, expected] of [[0,0],[114000,15],[228000,30],[300000,30]]) {
    assert.equal(points({ liquid })[2], expected)
  }
  for (const [emi, expected] of [[0,25],[10000,25],[30000,12.5],[50000,0],[70000,0]]) {
    assert.equal(points({ salary: 100000, emi })[3], expected)
  }
})

test('debt-free, equal debt, excessive debt and zero assets', () => {
  assert.equal(points({ assets: 0, debt: 0 })[4], 15)
  assert.equal(points({ debt: 400000 })[4], 7.5)
  assert.equal(points({ debt: 800000 })[4], 0)
  assert.equal(points({ debt: 9000000 })[4], 0)
  assert.equal(health({ assets: 0 }).score, 76)
})

test('missing values, zero income and undefined denominators explain N/A', () => {
  for (const result of [assess(null),health({ debt: undefined }),health({ salary: 0 }),
      health({ essential: 0, emi: 0 })]) {
    assert.equal(result.score, null)
    assert.ok(result.reasons.length)
  }
})

test('insights prioritize cash deficits and debt before allocation', () => {
  const input = { ...demo, salary: 0, debt: 900000 }
  const items = insights(input, assess(input), String)
  assert.deepEqual(items.map(i => i.title), ['Cash flow','Loans and repayments','Emergency savings','Income allocation'])
  assert.doesNotMatch(JSON.stringify(items), /NaN|Infinity/)
})

test('large INR balances and paise preserve a small surplus and negative net worth', () => {
  const result = calculate({
    salary: 10000000000000.25, essential: 9000000000000, lifestyle: 500000000000,
    emi: 400000000000, investments: 100000000000, liquid: 0,
    assets: 12000000000000, debt: 12000000000000.75,
  })
  assert.equal(result.monthlySurplus, 0.25)
  assert.equal(result.netWorth, -0.75)
  assert.equal(result.emergencyCoverage, 0)
})

test('zero outflows and salary have undefined ratios and no invented score', () => {
  const empty = Object.fromEntries(Object.keys(demo).map(key => [key, 0]))
  assert.deepEqual(calculate(empty), {
    totalExpenses: 0, remainingIncome: 0, monthlySurplus: 0, netWorth: 0, savingsRate: null, emiToIncome: null,
    emergencyCoverage: null, investmentRate: null,
  })
  assert.equal(assess(empty).score, null)
})

test('emergency coverage includes EMI even without essential expenses', () => {
  assert.equal(calculate({ ...demo, essential: 0 }).emergencyCoverage, 20)
  assert.equal(calculate({ ...demo, emi: 0 }).emergencyCoverage, 16 / 3)
})

test('component weights and half-point ties round correctly', () => {
  assert.deepEqual(health().parts.map(p => p.weight), [20, 10, 30, 25, 15])
  const input = { salary: 100, essential: 72, lifestyle: 0, investments: 0, emi: 28,
    liquid: 0, assets: 100, debt: 55 }
  assert.equal(assess(input).score, 21)
  assert.equal(assess({ ...input, debt: 55.01 }).score, 20)
  for (const threshold of [40, 60, 80]) {
    // Base score 25 for EMI, zero for debt, up to 30 each for savings and reserves.
    const savings = threshold === 40 ? 0 : 20
    const required = 100 - savings
    const liquid = (threshold - 0.5 - 25 - savings - Math.min(savings, 10)) * required / 5
    const values = { ...input, essential: required, emi: 0, assets: 1000, debt: 1000, liquid }
    assert.equal(assess(values).score, threshold)
    assert.equal(assess({ ...values, liquid: liquid - 0.01 }).score, threshold - 1)
  }
})

test('actual insight amounts, priority and target changes use current inputs', () => {
  const messages = (input, target = 6) => insights(input, assess(input), String, { mode: 'months', value: target })
  const find = (items, title) => items.find(item => item.title === title).text
  const items = messages(demo)
  assert.match(find(items, 'Cash flow'), /25000 remains/)
  assert.match(find(items, 'Emergency savings'), /68000 more/)
  assert.match(find(items, 'Loans and repayments'), /37.5%.*8.4%/)
  assert.match(find(items, 'Income allocation'), /31.6%.*12.6%.*21.1%/)
  assert.match(find(messages(demo, 4), 'Emergency savings'), /personal goal is met/)
  assert.match(find(messages({ ...demo, salary: 70000 }), 'Cash flow'), /breaks even/)
  assert.match(messages({ ...demo, salary: 50000 })[0].text, /exceed pay by 20000/)
  assert.match(find(messages({ ...demo, salary: 0 }), 'Income allocation'), /30000.*12000.*20000 per month/)
  assert.match(find(messages({ ...demo, essential: 0, emi: 0 }), 'Emergency savings'), /undefined/)
})

test('scenario scores use one target, allow N/A on either side and preserve inputs', () => {
  const actual = Object.freeze({ ...demo })
  for (const [preset, score] of [['Career Switch',85], ['Relocation',83],
    ['Increased Investments',85], ['Temporary Income Loss',null]]) {
    assert.equal(assess(project(actual, preset)).score, score)
  }
  assert.equal(assess(project(actual, null, { essential: 0, emi: 0 })).score, null)
  assert.equal(assess(project(actual, 'Relocation')).score, 83)
  assert.equal(assess(project({ ...actual, salary: 0 }, null, { salary: 95000 })).score, 85)
  assert.deepEqual(actual, demo)
})

import { expenseTotals, removeExpense } from '../src/calculations/expenses.ts'
import { readSaved } from '../src/inputs/storage.ts'

const transit = { name: 'Metro pass', amount: 2000, kind: 'Essential' }
const hobby = { name: 'Pottery', amount: 3000, kind: 'Lifestyle' }
const named = { ...demo, custom: [transit, hobby] }

test('custom costs match equivalent base expenses in metrics, score and insights', () => {
  const combined = { ...demo, essential: 32000, lifestyle: 15000 }
  assert.deepEqual(expenseTotals(named), { essential: 32000, lifestyle: 15000, required: 40000 })
  const result = calculate(named)
  assert.equal(result.monthlySurplus, 20000)
  assert.equal(result.savingsRate, 40000 / 95000 * 100)
  assert.equal(result.emergencyCoverage, 4)
  assert.deepEqual(assess(named), assess(combined))
  assert.deepEqual(insights(named, assess(named), String),
    insights(combined, assess(combined), String))
  assert.equal(assess(named).score, 84)
})

test('changing classification changes coverage but not surplus', () => {
  const revised = { ...named, custom: [{ ...transit, kind: 'Lifestyle' }, hobby] }
  assert.equal(calculate(revised).emergencyCoverage, calculate(demo).emergencyCoverage)
  assert.equal(calculate(revised).monthlySurplus, calculate(named).monthlySurplus)
  assert.equal(calculate({ ...named, essential: 0, emi: 0 }).emergencyCoverage, 80)
})

test('third category can cause a deficit and loss of savings points', () => {
  const data = { ...named, custom: [...named.custom, { ...hobby, name: 'Travel', amount: 20000.01 }] }
  assert.equal(calculate(data).monthlySurplus, -0.01)
  assert.equal(assess(data).parts[0].points, 0)
})

test('storage accepts legacy v1.0 records and round-trips named expenses', () => {
  for (const data of [demo, named, { ...demo, custom: [] }]) {
    assert.deepEqual(readSaved(JSON.stringify(data)), data)
  }
  assert.equal(readSaved('{'), null)
  assert.equal(readSaved(null), null)
})

test('invalid categories cannot enter calculations or saved records', () => {
  for (const custom of [null, [null], [{ ...transit, name: ' ' }], [{ ...hobby, name: 'EMIs' }],
    [{ ...hobby, name: 'x'.repeat(33) }], [{ ...hobby, kind: 'Other' }],
    [transit, { ...transit, name: ' METRO PASS ' }],
    ...[-1, 0.001, Infinity, '100', null].map(amount => [{ ...transit, amount }]),
    [1, 2, 3, 4].map(i => ({ ...transit, name: String(i) }))]) {
    const data = { ...demo, custom }
    assert.throws(() => calculate(data), RangeError)
    assert.equal(readSaved(JSON.stringify(data)), null)
  }
})

test('removal preserves remaining categories and restores original results', () => {
  const custom = removeExpense(named.custom, 0)
  assert.deepEqual(custom, [hobby])
  assert.equal(calculate({ ...demo, custom }).monthlySurplus, 22000)
  assert.deepEqual(calculate({ ...demo, custom: removeExpense(custom, 0) }), calculate(demo))
  assert.deepEqual(named.custom, [transit, hobby])
})

test('scenario totals count custom costs once without changing the original record', () => {
  const snapshot = JSON.stringify(named)
  assert.deepEqual(calculate(project(named, null)), calculate(named))
  const moved = project(named, 'Relocation')
  assert.equal(moved.essential, 38400)
  assert.equal(moved.lifestyle, 18000)
  assert.equal(calculate(moved).monthlySurplus, 10600)
  assert.equal(calculate(project(named, null, { essential: 30000 })).monthlySurplus, 22000)
  assert.equal(calculate(project(named, 'Temporary Income Loss')).monthlySurplus, -75000)
  assert.equal(JSON.stringify(named), snapshot)
})

import { defaultGoal, progress, readGoal, validGoal } from '../src/calculations/goal.ts'

const months = value => ({ mode: 'months', value })
const fixed = value => ({ mode: 'fixed', value })

test('month goals include custom essentials and EMIs but exclude lifestyle', () => {
  assert.deepEqual(progress(named, months(8)), { targetAmount: 320000, achieved: 50, remaining: 160000 })
  assert.deepEqual(progress(named, months(4)), { targetAmount: 160000, achieved: 100, remaining: 0 })
  assert.equal(progress({ ...named, emi: 0 }, months(2.5)).targetAmount, 80000)
})

test('projected targets follow commitments only in months mode', () => {
  const moved = project(named, 'Relocation')
  assert.equal(progress(moved, months(8)).targetAmount, 371200)
  assert.deepEqual(progress(moved, fixed(200000)), progress(named, fixed(200000)))
  assert.deepEqual(progress(moved, fixed(100000)), { targetAmount: 100000, achieved: 160, remaining: 0 })
})

test('no monthly commitments leaves fixed goal progress defined and coverage unavailable', () => {
  const data = { ...demo, essential: 0, emi: 0 }
  assert.equal(assess(data).score, null)
  assert.deepEqual(progress(data, months(6)), { targetAmount: null, achieved: null, remaining: null })
  assert.equal(progress(data, fixed(200000)).achieved, 80)
  assert.equal(progress(null, fixed(200000)).achieved, null)
  assert.equal(progress(null, months(6)).targetAmount, null)
})

test('stored modes and values round-trip and legacy or invalid goals fall back safely', () => {
  for (const goal of [months(9.5), fixed(234567.89)]) {
    assert.deepEqual(readGoal(JSON.stringify(goal)), goal)
  }
  assert.deepEqual(readGoal(null), months(6))
  assert.deepEqual(readGoal('{'), defaultGoal)
  for (const goal of [null, {}, fixed(-1), fixed(0), fixed(1.001), months(NaN), months(Infinity),
    months(0), months(''), { mode: 'other', value: 8 }]) {
    assert.equal(validGoal(goal), false)
    assert.equal(progress(demo, goal).achieved, null)
    assert.deepEqual(readGoal(JSON.stringify(goal)), defaultGoal)
  }
})

test('personal goals change insights without changing either score', () => {
  const moved = project(demo, 'Relocation')
  for (const goal of [months(12), fixed(100000), null]) {
    const actual = assess(demo)
    const messages = insights(demo, actual, String, goal)
    const note = messages.find(item => item.title === 'Emergency savings').text
    assert.match(note, /4.21 months.*6 months/)
    assert.match(note, !goal ? /N\/A/ : goal.mode === 'fixed' ? /goal is met/ : /296000 more/)
    assert.equal(actual.score, 85)
    assert.equal(assess(moved).score, 83)
  }
})

import { activeFinances, assetTotals } from '../src/calculations/assets.ts'
import { readAssets } from '../src/inputs/storage.ts'

const breakdown = {
  balances: { bank: 100000, deposits: 200000, market: 300000, epf: 400000, ppf: 50000,
    gold: 20000, property: 900000, other: 30000 },
  emergency: { bank: 50000, deposits: 100000, other: 10000 },
}

test('all eight balances count once, including earmarked portions', () => {
  assert.deepEqual(assetTotals(breakdown).totals, { assets: 2000000, liquid: 160000 })
  assert.deepEqual(assetTotals({ ...breakdown, emergency: {} }).totals, { assets: 2000000, liquid: 0 })
  assert.deepEqual(assetTotals({ balances: {}, emergency: {} }).totals, { assets: 0, liquid: 0 })
  assert.deepEqual(assetTotals({ balances: { bank: 0.1, deposits: 0.2 }, emergency: { bank: 0.1 } }).totals,
    { assets: 0.3, liquid: 0.1 })
})

test('earmarks cannot exceed each source even when the overall balance is sufficient', () => {
  for (const key of ['bank', 'deposits', 'other']) {
    const amount = breakdown.balances[key]
    for (const value of [amount + 0.01, -1, NaN, Infinity, 0.001]) {
      const bad = { ...breakdown, emergency: { [key]: value } }
      assert.equal(activeFinances(demo, 'detailed', bad), null)
      assert.ok(assetTotals(bad).errors[key])
    }
    assert.equal(assetTotals({ ...breakdown, emergency: { [key]: amount } }).totals.liquid, amount)
  }
  assert.equal(activeFinances({ ...demo, liquid: 900000 }, 'quick', breakdown), null)
  assert.equal(assetTotals({ balances: { market: -1 }, emergency: {} }).totals, null)
})

test('asset storage keeps old manual figures, restores both modes and rejects bad records', () => {
  assert.deepEqual(readSaved(JSON.stringify(named)), named)
  for (const mode of ['quick', 'detailed']) {
    const state = { mode, detail: breakdown }
    assert.deepEqual(readAssets(JSON.stringify(state)), state)
  }
  for (const raw of [null, '{', JSON.stringify(demo), JSON.stringify({ mode: 'detailed',
    detail: { ...breakdown, emergency: { bank: 200000 } } }), JSON.stringify({ mode: 'detailed',
    detail: { ...breakdown, emergency: { property: 100 } } })]) {
    assert.deepEqual(readAssets(raw), { mode: 'quick', detail: { balances: {}, emergency: {} } })
  }
})

test('switching modes never carries a quick amount into detailed balances or changes either draft', () => {
  const original = JSON.stringify([named, breakdown])
  const detailed = activeFinances(named, 'detailed', breakdown)
  assert.equal(detailed.assets, 2000000)
  assert.equal(calculate(detailed).netWorth, 1700000)
  assert.equal(calculate(detailed).emergencyCoverage, 4)
  assert.equal(assess(detailed).score, 88)
  assert.equal(project(detailed, 'Relocation').liquid, 160000)
  assert.equal(progress(detailed, fixed(200000)).achieved, 80)
  assert.deepEqual(activeFinances(named, 'quick', breakdown), named)
  assert.equal(JSON.stringify([named, breakdown]), original)
})

test('detailed balances can yield negative net worth and zero emergency coverage', () => {
  const actual = activeFinances(demo, 'detailed', { balances: { bank: 50000 }, emergency: {} })
  assert.equal(calculate(actual).netWorth, -250000)
  assert.equal(calculate(actual).emergencyCoverage, 0)
  assert.equal(assess(actual).parts[2].points, 0)
  assert.equal(assess(actual).parts[4].points, 0)
  assert.match(insights(actual, assess(actual), String).find(i => i.title === 'Loans and repayments').text, /250000/)
})

test('cash flow includes custom costs and EMIs once, then subtracts investments', () => {
  const result = calculate(named)
  assert.equal(result.totalExpenses, 55000)
  assert.equal(result.remainingIncome, 40000)
  assert.equal(result.monthlySurplus, 20000)
  const overinvested = calculate({ ...named, investments: 40000.01 })
  assert.equal(overinvested.monthlySurplus, -0.01)
  assert.equal(overinvested.savingsRate, result.savingsRate)
  assert.equal(overinvested.remainingIncome, 40000)
})

test('cash flow preserves negative remaining income and undefined rates', () => {
  const result = calculate({ ...named, salary: 0 })
  assert.equal(result.remainingIncome, -55000)
  assert.equal(result.monthlySurplus, -75000)
  assert.equal(result.savingsRate, null)
})

test('potential savings and flexibility scale independently and cap at 20 and 10', () => {
  const input = { ...demo, salary: 100000, essential: 65000 }
  for (const [investments, expected] of [[15000, 0], [10000, 5], [5000, 10], [0, 10]]) {
    const result = assess({ ...input, investments })
    assert.deepEqual(result.parts.slice(0, 2).map(p => p.points), [15, expected])
  }
  assert.deepEqual(points({ investments: 0 }).slice(0, 2), [20, 10])
  assert.deepEqual(points({ investments: 45000 }).slice(0, 2), [20, 0])
})

test('a one-paisa deficit zeros both components even with a Good overall score', () => {
  const input = { ...demo, investments: 45000.01, liquid: 228000, debt: 0 }
  const result = assess(input)
  assert.equal(result.score, 70)
  assert.equal(rating(result.score), 'Good')
  assert.deepEqual(result.parts.slice(0, 2).map(p => p.points), [0, 0])
  assert.match(insights(input, result, String)[0].text, /exceed pay by 0.01/)
})

test('zero income leaves the total undefined and debt exceptions do not invalidate other components', () => {
  const zero = health({ salary: 0 })
  assert.equal(zero.flexibility, null)
  assert.equal(zero.score, null)
  assert.deepEqual(zero.parts.slice(0, 2).map(p => p.points), [0, 0])
  const noAssets = health({ assets: 0, liquid: 0 })
  assert.equal(noAssets.debt, null)
  assert.equal(noAssets.score, 55)
  assert.equal(health({ assets: 0, liquid: 0, debt: 0 }).score, 70)
})

test('scenario flexibility responds to investments while the personal goal affects only progress', () => {
  const projected = project(demo, null, { investments: 40250 })
  const expected = assess({ ...demo, investments: 40250 })
  assert.deepEqual(assess(projected), expected)
  assert.equal(expected.flexibility, 5)
  assert.equal(expected.score, 80)
  assert.equal(expected.metrics.savingsRate, assess(demo).metrics.savingsRate)
  for (const goal of [fixed(100000), months(12), null]) {
    insights(projected, expected, String, goal)
    assert.deepEqual(assess(projected), expected)
    assert.equal(assess(demo).score, 85)
  }
  assert.equal(assess(project(demo, 'Temporary Income Loss')).score, null)
})

import { goalPercentage } from '../src/calculations/goal.ts'
import { parseAmount } from '../src/inputs/parseAmount.ts'

test('goal labels preserve incomplete, zero, exceeded and undefined states', () => {
  for (const digits of [1, 2]) {
    assert.equal(goalPercentage(progress(demo, fixed(160000.01)).achieved, digits), '<100%')
    assert.equal(goalPercentage(null, digits), 'N/A')
  }
  assert.equal(goalPercentage(0, 1), '0.0%')
  assert.equal(goalPercentage(0.0001, 1), '<0.1%')
  assert.equal(goalPercentage(120, 1), '120.0%')
})

test('INR entry parses grouped amounts and rejects malformed or missing amounts', () => {
  assert.equal(parseAmount(' ₹ 1,25,000.75 '), 125000.75)
  for (const text of ['', ' ', '-10', '1.234', '1,23', '1e4', 'NaN', 'Infinity', '12₹34']) {
    assert.ok(Number.isNaN(parseAmount(text)))
  }
})

test('cross-check cash flow and score across 1,080 fictional combinations', () => {
  let cases = 0
  for (const salary of [0, 50000, 100000])
  for (const emi of [0, 5000, 10000, 30000, 50000])
  for (const investments of [0, 5000, 30000])
  for (const essential of [0, 20000])
  for (const liquid of [0, 50000, 300000])
  for (const debt of [0, 200000, 500000, 600000]) {
    const data = { ...demo, salary, emi, investments, essential, liquid, debt, assets: 500000 }
    const result = assess(data)
    const expenses = essential + 12000 + emi
    const free = salary - expenses - investments
    assert.equal(result.metrics.totalExpenses, expenses)
    assert.equal(result.metrics.monthlySurplus, free)
    assert.equal(result.metrics.netWorth, 500000 - debt)
    if (!salary || !(essential + emi)) {
      assert.equal(result.score, null)
    } else {
      const savings = free < 0 ? 0 : Math.min(20, (salary - expenses) * 100 / salary)
      const flexibility = Math.max(0, Math.min(10, free * 100 / salary))
      const reserves = Math.min(30, 5 * liquid / (essential + emi))
      const repayments = Math.min(25, Math.max(0, 31.25 - 62.5 * emi / salary))
      const leverage = Math.max(0, 15 - 15 * debt / 500000)
      assert.equal(result.score, Math.round(savings + flexibility + reserves + repayments + leverage))
    }
    cases++
  }
  assert.equal(cases, 1080)
})
