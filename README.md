# FinSight · v1.1 development

A browser-based financial health dashboard for young salaried professionals in India. All amounts use INR and Indian digit grouping.

## Problem and audience

A salary figure alone cannot tell someone how much remains after loan payments, how long emergency savings would last, or whether a move would strain their budget. FinSight brings monthly cash flow and current balances together so users can compare decisions without changing their saved figures.

## Try it locally

Use Node.js 22.13+ on the 22.x line or Node.js 24, with npm. From the project root run

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. No account, API keys, database or environment file is required. Use the same browser profile, hostname and port to revisit saved figures.

Start at **How financially healthy are you?**. Choose **Calculate my financial health** to enter or review your figures. **View my financial health** validates the inputs, saves them in this browser and opens your snapshot. Returning users can select **Continue with saved financial data** to open the snapshot directly. Opening or reloading FinSight always shows the welcome screen.

**Explore demo** uses fictional figures in memory. Editing demo figures, goals or assets never replaces personal records. Exit demo to return to the welcome screen. The demo salary of ₹95,000 leaves ₹25,000 after all monthly outflows. Liquid savings cover 4.21 months and the fixed six-month scoring benchmark gives a score of 85/100. Select **Relocation** to see projected surplus fall to ₹16,600. **Reset scenario** returns the projection to current figures. In demo mode, **Reset to Demo Data** restores the example and six-month goal.

## Product features

- Review six metrics and contextual observations before exploring the optional score breakdown.
- Inspect the allocation doughnut and compare assets against outstanding debt. Use Tab and the arrow keys to explore chart tooltips. The values also appear as text.
- Set a personal goal in months or fixed INR. Monthly commitments include base essentials, custom Essential expenses and EMIs. A months-based goal tracks these commitments. A fixed amount stays constant.
- Compare current and projected cash flow, income ratios, emergency coverage and score. Presets illustrate a 20% salary increase, a 20% increase in both expense categories, a 25% investment increase or temporary zero salary. Every projected monthly amount is editable.

## Inputs and assumptions

Enter non-negative amounts with up to two decimal places. Salary means monthly take-home pay. Separate essential and lifestyle expenses from EMIs (equated monthly instalments) and investments. Record each outflow once. Liquid emergency savings are already part of total assets. Outstanding debt is the remaining balance across loans, distinct from monthly payments.

This is a single-month snapshot. The model holds balances constant in projections and does not forecast interest, tax, investment returns or future withdrawals. Negative surplus and net worth are valid results.

### Asset entry modes

**Quick entry** uses the manual total and liquid savings. The total must already include the emergency amount. Existing records open in Quick mode.

**Detailed entry** uses the sum of bank savings and cash, fixed deposits, stocks and mutual funds, EPF, PPF, gold and jewellery, property and other assets. Enter current values in INR, leaving unused categories blank. Report property before loan deductions because outstanding debt is subtracted separately. The allocation chart displays only positive balances.

Only amounts explicitly earmarked from bank savings and cash, fixed deposits and accessible other assets count as liquid emergency savings. Each allocation is capped by validation at its own balance. No amount is earmarked automatically. An earmark is a subset of the balance and never increases total assets.

Switching modes changes the figures used throughout the dashboard and simulator. The two drafts remain separate, with no conversion or initial allocation. Only valid values persist across reloads. Reset to Demo Data affects only the demo session.

## Calculation reference

| Metric | Formula |
| --- | --- |
| Total expenses | Essentials + lifestyle + custom expenses + EMIs |
| Remaining income | Take-home salary − total expenses |
| Unallocated monthly surplus | Remaining income − investments |
| Potential Savings Rate | (Investments + unallocated surplus) ÷ take-home salary × 100 |
| EMI share | EMIs ÷ salary × 100 |
| Emergency coverage | Liquid savings ÷ (essentials + EMIs), in months |
| Net worth | Total assets − outstanding debt |
| Investment rate | Investments ÷ salary × 100 |
| Emergency progress | Liquid savings ÷ personal target amount × 100 |

Unallocated surplus is money left to spend or save. The Potential Savings Rate includes this amount without assuming it was actually saved. Cash arithmetic uses integer paise. A zero denominator gives **N/A**. The progress bar fills at 100% while the label can exceed it. During a deficit, the doughnut shows actual outflows and a separate warning reports the shortfall.

### Illustrative financial health score

Each component is clamped between zero and its weight. Rates in this table are percentages. The final sum is rounded once to the nearest integer.

| Component | Maximum | Points before clamping |
| --- | ---: | --- |
| Potential savings | 20 | 20 × potential savings rate ÷ 20, or zero with a deficit |
| Monthly cash flow flexibility | 10 | 10 × (unallocated surplus ÷ take-home pay × 100) ÷ 10, or zero with a deficit |
| Emergency fund | 30 | 30 × months covered ÷ 6 |
| EMI share | 25 | 25 × (50 − EMI share) ÷ 40 |
| Debt burden | 15 | 15 × (1 − debt ÷ assets) |

With no debt, the debt component earns 15 even when assets are zero. Positive debt with zero assets earns zero debt points even though the ratio itself is undefined. Missing financial inputs or undefined required ratios produce **N/A** with an explanation.

**80–100** Strong · **60–79** Good · **40–59** Needs Attention · **0–39** Vulnerable

The score and rule-based insights depend on user-provided information and configurable assumptions. They are illustrative and unvalidated and do not constitute a credit score or professional financial assessment.

### Reading the score

Potential savings points rise linearly from 0% to 20%. Flexibility points rise linearly from 0% to 10%. Both measures include unallocated surplus, but only potential savings includes investments. They overlap and neither verifies actual savings. A deficit triggers a warning and zeros both components regardless of the total score. Emergency points rise linearly until six months of coverage. EMIs earn full points through 10% of pay and zero at 50% or more. Debt points fall from 15 with zero debt to zero when debt reaches total assets. Classifications use the rounded total, with half points rounding up. Component values shown to two decimals can differ slightly from the precision used in the sum.

For the fictional example, the six-month target is ₹2,28,000. The five components contribute 20, 10, approximately 21.0526, 25 and 9.375 points. The result is **85/100 (Strong)**. Changing the personal goal to twelve months raises the target to ₹4,56,000 and leaves the score at **85/100 (Strong)**.

Zero pay makes income-based ratios undefined. If essentials and EMIs are both zero, emergency coverage is undefined. Neither case earns a substitute score. Personal goals accept positive amounts or months with up to two decimal places. Zero commitments make a months-based target unavailable. Fixed INR progress remains available. Invalid goal edits leave the last valid setting saved and do not invalidate the score.

### Personalised insight rules

The four messages are recalculated from the actual inputs and selected target on every valid edit. Invalid financial inputs pause the insights until corrected. A valid zero can still produce meaningful messages even when the overall score is unavailable.

| Topic | Rule |
| --- | --- |
| Cash flow | Show the amount left, a break-even message or the deficit after investments. A deficit takes first priority. |
| Debt burden | Show debt relative to assets and EMIs relative to pay. Flag positive debt with no assets, debt at least equal to positive assets, or an EMI share of at least 50%. With zero salary, show the monthly EMI amount. |
| Emergency savings | Show the personal gap (target less liquid savings, floored at zero) and coverage against the separate six-month scoring benchmark. Flag coverage below one month. |
| Income allocation | Show essentials, lifestyle costs and investments as shares of pay, or as INR amounts when salary is zero. EMIs appear in the debt message. |

Warnings appear in order of deficit, high debt burden and low reserves. Break-even cash flow, EMI shares above 10% but below 50%, and other reserve gaps follow before routine observations. Ties retain the topic order above.

These fixed rules cannot verify balances, predict future costs or account for dependants, income stability, loan terms or personal risk tolerance. A high total can coexist with a warning. Percentages in insights are rounded to one decimal and can exceed 100% when outflows exceed pay. The rules do not recommend financial products.

### Current and projected scores

Both columns use identical weights and the fixed six-month benchmark. The simulator recalculates personal targets using projected commitments in months mode and keeps the same rupee target in fixed mode. Presets start from current inputs each time. Manual overrides replace individual projected monthly figures. Salary affects savings and EMI shares, essentials and EMIs affect coverage, and lifestyle costs affect savings. Increasing investments reduces surplus by the same amount, leaving the potential savings rate unchanged unless salary or other costs change. Higher contributions can reduce flexibility points. A deficit removes both savings and flexibility points. Liquid savings, assets and debt stay fixed.

With the fictional six-month example, Relocation changes **85 → 83**, while Career Switch and Increased Investments both leave the rounded score at **85**. Temporary Income Loss produces **85 → N/A**. Each side is assessed independently. If either score is undefined, the score change is also N/A. Both scores are unavailable when both columns have zero take-home income. Positive debt with zero assets earns zero debt points in each column.

Scenario edits stay in memory and never replace the saved inputs or dashboard insights. Reset scenario clears the preset and overrides. Changing the shared personal goal updates both progress columns and dashboard insights without changing either score.

## Technology and architecture

React 19 and TypeScript power the interface. Vite 6 builds the application, Tailwind CSS 4 provides responsive styling, Recharts 3 renders charts and Lucide supplies icons.

| Path | Responsibility |
| --- | --- |
| [src/calculations](src/calculations) | Pure financial formulas, validation, scoring, insight rules and scenario transformations |
| [src/inputs](src/inputs) | INR entry, draft validation and browser storage |
| [src/dashboard](src/dashboard) | Dashboard composition, demo data, charts, score and shared emergency target |
| [src/simulator](src/simulator) | Separate projected drafts and side-by-side comparison |
| [tests](tests) | Node test runner and deterministic fictional fixtures |

The dashboard derives results from valid inputs. The simulator copies the current values, applies preset changes and manual overrides, then runs the same calculations with the same target. Scenario edits never write to the actual financial record.

## Privacy

The app saves the last valid inputs and any custom expenses in plain JSON under `finsight.inputs.v1` in browser LocalStorage. FinSight has no backend or analytics and does not send the financial inputs to a server. Anyone with access to that browser profile can read them. The active asset mode and last valid breakdown are stored under `finsight.assets.v1`. The goal mode and value are stored separately under `finsight.emergencyGoal.v1`. Existing records default to six months. Scenario edits reset on reload. Storage restrictions can prevent persistence.

To remove personal values, close the app and clear site data for its origin. Keep real financial records, browser storage dumps and personal screenshots out of Git.

## Verification

```sh
npm test
npm run lint
npm run test:journey
npm run build
npm run preview
```

The browser regression suite uses installed Google Chrome and an isolated Vite server on port 5196. It checks entry validation, returning users, demo isolation and keyboard navigation on a mobile viewport.

The unit tests run TypeScript directly with Node's type stripping. They cover demo formulas, paise, large balances, zero denominators, invalid amounts, deficits, scenario isolation, score boundaries and insight ordering. ESLint checks source and tests. The build runs TypeScript checks and produces static files in `dist/`. Preview serves that build locally.

For browser regression checks, edit each field, reload to verify persistence, check both reset buttons, inspect chart values with the keyboard and repeat at narrow and wide viewport widths. Use fictional inputs only.

## Future roadmap

- Automate browser regression tests across Chromium, Firefox and WebKit.
- Reduce the initial chart bundle and track build size over time.
- Validate keyboard and screen-reader flows with assistive technology users.
