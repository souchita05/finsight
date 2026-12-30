export const inputs = {
  salary: 'Monthly pay received after tax and payroll deductions. Exclude one-off bonuses. This funds your outflows and sets the denominator for income ratios.',
  essential: 'Include recurring needs such as rent, groceries and utilities. Exclude EMIs and named custom expenses. These costs reduce surplus and increase emergency needs.',
  lifestyle: 'Include discretionary costs such as dining and entertainment. Exclude named custom costs and essentials. These reduce surplus but do not increase emergency needs.',
  emi: 'Monthly loan instalments, including principal and interest. Exclude outstanding balances. EMIs reduce surplus, increase emergency needs and determine the EMI ratio.',
  investments: 'Monthly contributions from take-home pay. Exclude existing holdings and payroll deductions. Contributions reduce unallocated surplus but count toward potential savings.',
  liquid: 'Accessible money earmarked for emergencies. Include it within total assets and exclude locked balances. It determines months covered and goal progress.',
  assets: 'Current value of everything owned, including emergency savings once. Do not subtract debt here. Assets determine net worth and the debt ratio.',
  debt: 'Outstanding principal on loans and other unpaid balances. Exclude future interest and monthly instalments already paid. Debt reduces net worth and affects the score.',
}

export const metrics = {
  score: 'Illustrative, unvalidated total of five components. Uses six months of emergency coverage regardless of your personal goal. It cannot verify actual savings.',
  monthlySurplus: 'Take-home income less expenses, EMIs and investments. The unallocated balance drives flexibility. A deficit earns zero for both savings and flexibility.',
  savingsRate: 'Investments plus unallocated surplus, divided by take-home income × 100. Excludes existing savings. This measures potential, not verified savings. Full points at 20% unless in deficit.',
  flexibility: 'Unallocated surplus divided by take-home income × 100. Excludes money already invested. Full points at 10%. A deficit earns zero.',
  emiToIncome: 'Monthly loan payments divided by take-home income × 100. Exclude the outstanding loan balance. Points fall from full at 10% to zero at 50%.',
  emergencyCoverage: 'Liquid emergency savings divided by essentials, including custom essentials, plus EMIs. Excludes lifestyle costs and investments. Zero commitments make coverage undefined.',
  investmentRate: 'Monthly investments divided by take-home income × 100. Excludes existing holdings. Investments also count toward potential savings.',
  netWorth: 'All assets in the active mode minus outstanding debt. Emergency funds are already included. Monthly instalments are not deducted again.',
  totalExpenses: 'Essential and lifestyle costs, including custom expenses and EMIs once. Investments are deducted separately to calculate surplus.',
  remainingIncome: 'Take-home income after expenses and EMIs, before investments. This amount determines the potential savings rate.',
  targetAmount: 'A fixed INR amount or selected months multiplied by essential commitments. Changes personal progress only. The score always uses six months.',
  achieved: 'Earmarked liquid savings divided by the personal target × 100. Excludes other assets. Progress can exceed 100% without increasing score points.',
  remaining: 'Personal target less accessible emergency savings, with a minimum of zero. Other assets are excluded. This gap does not affect scoring.',
}

export const projected = {
  salary: 'Use expected monthly pay after deductions, excluding one-off bonuses. Changes projected income ratios, surplus and flexibility.',
  essential: 'Include all expected essentials and custom essential costs once. Exclude EMIs. Changes projected surplus, emergency coverage and month-based targets.',
  lifestyle: 'Include discretionary and custom lifestyle expenses once. Exclude essential bills and EMIs. Reduces projected surplus and potential savings.',
  emi: 'Use projected monthly instalments, excluding the loan balance. Changes the projected EMI ratio, surplus and emergency commitments.',
  investments: 'Enter expected monthly contributions from take-home pay, excluding existing holdings. These reduce flexibility and can cause a projected deficit.',
}
