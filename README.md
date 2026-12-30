# FinSight · v1.0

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

The first visit uses **fictional demo data**. The demo salary of ₹95,000 leaves ₹25,000 after all monthly outflows. Liquid savings cover 4.21 months and the illustrative six-month target gives a score of 85/100. Select **Relocation** to see projected surplus fall to ₹16,600. **Reset scenario** returns the projection to current figures. **Reset to Demo Data** overwrites the eight saved financial inputs with the fictional example.

## Product features

- Edit eight amounts and see six metrics, a score breakdown and prioritised insights update immediately.
- Inspect the allocation doughnut and compare assets against outstanding debt. Use Tab and the arrow keys to explore chart tooltips. The values also appear as text.
- Change the emergency target in months. Six months is an illustrative starting point.
- Compare current and projected cash flow, income ratios, emergency coverage and score. Presets illustrate a 20% salary increase, a 20% increase in both expense categories, a 25% investment increase or temporary zero salary. Every projected monthly amount is editable.

## Inputs and assumptions

Enter non-negative amounts with up to two decimal places. Salary means monthly take-home pay. Separate essential and lifestyle expenses from EMIs (equated monthly instalments) and investments. Record each outflow once. Liquid emergency savings are already part of total assets. Outstanding debt is the remaining balance across loans, distinct from monthly payments.

This is a single-month snapshot. The model holds balances constant in projections and does not forecast interest, tax, investment returns or future withdrawals. Negative surplus and net worth are valid results.

## Calculation reference

| Metric | Formula |
| --- | --- |
| Monthly surplus | Salary − essentials − lifestyle − EMIs − investments |
| Savings rate | (Investments + surplus) ÷ salary × 100 |
| EMI share | EMIs ÷ salary × 100 |
| Emergency coverage | Liquid savings ÷ (essentials + EMIs), in months |
| Net worth | Total assets − outstanding debt |
| Investment rate | Investments ÷ salary × 100 |
| Emergency progress | Coverage ÷ target months × 100 |

Cash arithmetic uses integer paise. A zero denominator gives **N/A**. The progress bar fills at 100% while the label can exceed it. During a deficit, the doughnut shows actual outflows and a separate warning reports the shortfall.

### Illustrative financial health score

Each component is clamped between zero and its weight. Rates in this table are percentages. The final sum is rounded once to the nearest integer.

| Component | Maximum | Points before clamping |
| --- | ---: | --- |
| Savings | 30 | 30 × savings rate ÷ 20, or zero with a deficit |
| Emergency fund | 30 | 30 × months covered ÷ target months |
| EMI share | 25 | 25 × (50 − EMI share) ÷ 40 |
| Debt burden | 15 | 15 × (1 − debt ÷ assets) |

With no debt, the debt component earns 15 even when assets are zero. Positive debt with zero assets leaves the ratio undefined. Missing inputs, invalid targets or undefined required ratios produce **N/A** with an explanation.

**80–100** Strong · **60–79** Good · **40–59** Needs Attention · **0–39** Vulnerable

The score and rule-based insights depend on user-provided information and configurable assumptions. They are illustrative and do not constitute a credit score or professional financial assessment.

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

The app saves the last valid eight inputs in plain JSON under `finsight.inputs.v1` in browser LocalStorage. FinSight has no backend or analytics and does not send the financial inputs to a server. Anyone with access to that browser profile can read them. The target and scenario edits are temporary and reset on reload. Storage restrictions can prevent persistence.

To remove personal values, reset to demo data or close the app and clear site data for its origin. Keep real financial records, browser storage dumps and personal screenshots out of Git.

## Verification

```sh
npm test
npm run lint
npm run build
npm run preview
```

The tests run TypeScript directly with Node's type stripping. They cover demo formulas, paise, large balances, zero denominators, invalid amounts, deficits, scenario isolation, score boundaries and insight ordering. ESLint checks source and tests. The build runs TypeScript checks and produces static files in `dist/`. Preview serves that build locally.

For browser regression checks, edit each field, reload to verify persistence, check both reset buttons, inspect chart values with the keyboard and repeat at narrow and wide viewport widths. Use fictional inputs only.

## Future roadmap

- Automate browser regression tests across Chromium, Firefox and WebKit.
- Reduce the initial chart bundle and track build size over time.
- Validate keyboard and screen-reader flows with assistive technology users.
