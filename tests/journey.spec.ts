import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const storage = (page: Page) => page.evaluate(() => ({ ...localStorage }))
const welcome = 'How financially healthy are you?'
const snapshot = 'Your financial snapshot'
const personal = {
  salary: 110000, essential: 30000, lifestyle: 10000, emi: 5000, investments: 15000,
  liquid: 125000, assets: 650000, debt: 100000,
}
const saved = {
  'finsight.inputs.v1': JSON.stringify(personal),
  'finsight.assets.v1': JSON.stringify({ mode: 'detailed', detail: {
    balances: { bank: 123000, property: 900000 }, emergency: { bank: 120000 },
  } }),
  'finsight.emergencyGoal.v1': JSON.stringify({ mode: 'fixed', value: 300000 }),
}

test('welcome gates results, validates a new form and restores saved figures on request', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: welcome })).toBeVisible()
  await expect(button(page, 'Continue with saved financial data')).toHaveCount(0)
  await expect(page.getByText('Financial Health Score')).toHaveCount(0)
  await button(page, 'Calculate my financial health').click()
  await expect(page.locator('#salary')).toHaveValue('')
  await button(page, 'View my financial health').click()
  await expect(page.locator('#salary')).toBeFocused()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByText(snapshot)).toHaveCount(0)
  for (const [key, value] of Object.entries(personal)) await page.locator('#' + key).fill(String(value))
  expect(await storage(page)).toEqual({})
  await button(page, 'View my financial health').click()
  await expect(page.getByText(snapshot)).toBeVisible()
  await expect(page.getByText('₹50,000', { exact: true }).first()).toBeVisible()
  await page.reload()
  await expect(page.getByText(welcome)).toBeVisible()
  await expect(page.getByText(snapshot)).toHaveCount(0)
  await button(page, 'Continue with saved financial data').click()
  await expect(page.getByText('₹5,50,000', { exact: true }).first()).toBeVisible()
  await button(page, 'Edit financial inputs').click()
  await expect(page.locator('#salary')).toHaveValue('1,10,000')
  await page.locator('#salary').fill('1')
  await button(page, 'Back to welcome').click()
  expect(JSON.parse((await storage(page))['finsight.inputs.v1'])).toEqual(personal)
})

test('demo edits, detailed balances, goals, reset and scenarios never write personal records', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(entries => Object.entries(entries).forEach(([key, value]) =>
    localStorage.setItem(key, value)), saved)
  await page.reload()
  await button(page, 'Explore demo').click()
  await expect(page.getByText('85', { exact: true })).toBeVisible()
  await page.locator('#personal-goal').fill('12')
  await button(page, 'Edit financial inputs').click()
  await page.locator('#salary').fill('120000')
  await button(page, 'Detailed entry').click()
  await page.locator('#balances-bank').fill('500000')
  await page.locator('#emergency-bank').fill('200000')
  await button(page, 'View my financial health').click()
  await page.getByRole('button', { name: /^Relocation/ }).click()
  await page.locator('#projected-salary').fill('1000')
  await expect(page.getByText(/Projected monthly deficit/)).toBeVisible()
  await button(page, 'Edit financial inputs').click()
  await button(page, 'Reset to Demo Data').click()
  await button(page, 'View my financial health').click()
  await button(page, 'Exit demo').click()
  expect(await storage(page)).toEqual(saved)
  await button(page, 'Continue with saved financial data').click()
  await expect(page.getByText('₹9,23,000', { exact: true }).first()).toBeVisible()
  await expect(page.locator('#personal-goal')).toHaveValue('300000')
  await expect(page.getByRole('heading', { name: 'Asset allocation' })).toBeVisible()
})

test('mobile demo supports keyboard planning without creating a returning user', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  await button(page, 'Explore demo').click()
  await expect(page.getByText('What this means for you')).toBeVisible()
  await expect(page.getByText(/Strong|Vulnerable|Needs Attention/)).toHaveCount(0)
  await page.locator('summary').click()
  await expect(page.getByText(/Monthly cash flow flexibility ·/)).toBeVisible()
  await page.getByRole('link', { name: 'Plan your next move' }).click()
  for (const name of ['Career Switch', 'Relocation', 'Change in Investments', 'Temporary Income Loss']) {
    const card = page.getByRole('button', { name: new RegExp('^' + name) })
    await card.focus()
    await page.keyboard.press('Enter')
    await expect(card).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#plan [aria-pressed=true]')).toHaveCount(1)
  }
  await expect(page.locator('#projected-salary')).toBeVisible()
  await expect(page.getByText(/Projected score N\/A/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await button(page, 'Exit demo').click()
  await expect(button(page, 'Continue with saved financial data')).toHaveCount(0)
  expect(await storage(page)).toEqual({})
})
