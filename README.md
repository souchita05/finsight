# FinSight — Understand your money. Plan your next move.

[Live application](https://souchita05.github.io/finsight/) · [Release history](CHANGELOG.md) · [Screenshots](#visual-walkthrough)

## Product overview

A salary, a bank balance and a list of loan payments answer different questions. For young salaried professionals in India, it can be hard to tell how much money is free each month or how long savings would last after an income change.

FinSight brings monthly cash flow and current balances into one INR snapshot. You can see what remains after investments, check emergency reserves and explore a decision before changing your budget.

**Version status** — This guide covers unreleased v1.1 on `feature/v1.1`. The live link follows `main`. Run this branch locally to try the screens below.

![FinSight welcome screen with personal and demo entry options](docs/screenshots/welcome.png)

## Product features

| Question | What FinSight shows |
| --- | --- |
| Where does my salary go? | Income allocation and a monthly cash flow summary separate expenses, EMIs, investments and unallocated surplus. Add up to three named Essential or Lifestyle expenses. |
| What do I own and owe? | Quick entry accepts totals. Detailed entry sums eight categories, shows asset allocation and tracks the portion earmarked for emergencies. Compare assets with debt and see net worth. |
| How long could my reserves last? | Coverage in months, a personal goal in months or fixed INR, progress and the remaining gap. |
| What deserves attention? | Six headline metrics, contextual insights and an expandable illustrative score. Circled question marks explain fields and calculations on hover, keyboard focus or tap. |
| What would change if I moved or changed jobs? | The Life Decision Simulator compares one editable projection with current figures side by side. |

## User journey

1. **Welcome and financial inputs.** The opening screen keeps results hidden. Choose **Calculate my financial health** to enter or review figures. Use zero for a required amount that does not apply. **View my financial health** validates the form before saving personal inputs and opening the snapshot.
2. **Financial snapshot and insights.** Review surplus, net worth, potential savings rate, investment rate, EMI burden and emergency coverage. **What this means for you** explains the figures. Set a personal emergency goal here or expand the score calculation.
3. **Plan your next move.** Choose a scenario under **Planning your next big move?** Adjust projected salary, essentials, lifestyle costs, EMIs and investments. **Reset scenario** restores current figures. Choosing a different preset replaces the projection.

**Editing and returning.** Choose **Edit financial inputs**, change the figures and submit again. Returning to welcome discards unsubmitted edits. Valid personal goal changes save separately. **Continue with saved financial data** opens the snapshot when a valid record is available.

**Exploring safely.** **Explore demo** opens a fictional snapshot. Demo edits, goal changes and **Reset to Demo Data** stay in the demo session. Exit demo to return to welcome. Neither demo nor scenario changes overwrite saved personal figures.

## Visual walkthrough

All screenshots use fictional data. The detailed example splits the demo totals across categories.

### Guided inputs

![Monthly cash flow and quick balance fields with fictional INR amounts](docs/screenshots/inputs.png)

### Financial snapshot and insights

With ₹95,000 take-home pay, ₹50,000 in expenses including EMIs and ₹20,000 invested, ₹25,000 remains unallocated. The potential savings rate is 47.37%. The ₹1,60,000 reserve covers 4.21 months of commitments.

![Snapshot showing ₹25,000 surplus, ₹5,00,000 net worth, a score of 85 and four contextual insights](docs/screenshots/snapshot.png)

### Detailed asset breakdown

The ₹8,00,000 total already includes ₹1,00,000 earmarked from bank savings and ₹60,000 from fixed deposits.

![Allocation of ₹8,00,000 across eight fictional asset balances](docs/screenshots/assets.png)

<details>
<summary>View the detailed entry fields and emergency allocations</summary>

![Detailed balances with separate emergency portions for accessible assets](docs/screenshots/asset-inputs.png)

</details>

### Life Decision Simulator

In this relocation example, monthly costs rise by ₹8,400. Surplus falls to ₹16,600 and a six-month personal target rises from ₹2,28,000 to ₹2,64,000.

![Relocation comparison with editable projected amounts and a score change from 85 to 83](docs/screenshots/simulator.png)

## Technical documentation

### Architecture

FinSight is a client-side React 19 and TypeScript 5.9 application built with Vite 6. Tailwind CSS 4 styles the interface, Recharts 3 draws the charts and Lucide React supplies icons. React hooks manage drafts and persistence. The dashboard and simulator share pure TypeScript calculations.

| Path | Responsibility |
| --- | --- |
| [src/main.tsx](src/main.tsx) and [src/App.tsx](src/App.tsx) | Mount React, manage the welcome, form and results screens, and load the dashboard on demand |
| [src/inputs](src/inputs) | Parse INR, validate forms, manage custom expenses, asset drafts and browser storage |
| [src/calculations](src/calculations) | Aggregate expenses and assets, calculate metrics, goals, scores, insights and projections |
| [src/dashboard](src/dashboard) | Render metrics, charts, monthly cash flow, emergency goals, help and score breakdown. Holds the fictional sample |
| [src/simulator](src/simulator) | Manage projected inputs and display comparisons |
| [tests](tests) | Node unit tests and Playwright browser journeys |
| [docs/screenshots](docs/screenshots) | Demo-only images linked from this guide |

### Run locally

Use Node.js 24 (the CI version), npm and a checkout containing the local feature branch. From the repository root run

```sh
git switch feature/v1.1
npm ci
npm run dev
```

Open the local URL printed by Vite. No account, API key or backend is required.

```sh
npm test
npm run test:journey
npm run lint
npm run build
npm run preview -- --base /finsight/
```

The browser suite needs installed Google Chrome and port 5196 free. Playwright starts its own server. The build runs TypeScript with `--noEmit` before Vite writes `dist/`. Open the preview server at `/finsight/`.

### Financial formulas and assumptions

Enter non-negative INR amounts with up to two decimal places. Monetary totals use paise. Use monthly take-home pay after payroll deductions. Record each expense once, removing any named custom amount from its base category. Essentials and lifestyle below each include their own custom items.

| Metric | Calculation |
| --- | --- |
| Total monthly expenses | Essentials + lifestyle + monthly EMI payments |
| Remaining income | Take-home pay − total monthly expenses |
| Unallocated surplus | Remaining income − monthly investments |
| Potential savings rate | 100 × (investments + surplus) / take-home pay |
| Cash flow flexibility | 100 × surplus / take-home pay |
| Investment rate | 100 × monthly investments / take-home pay |
| EMI-to-income ratio | 100 × monthly EMIs / take-home pay |
| Net worth | Total current assets − total outstanding debt balance |
| Monthly essential commitments | Essentials + monthly EMIs |
| Emergency coverage | Liquid emergency savings / monthly essential commitments |
| Personal target | Months × monthly commitments, rounded to paise, or a fixed INR amount |
| Goal progress and gap | 100 × liquid savings / target and max(target − liquid savings, 0) |

**Balances.** An EMI is a monthly instalment. Outstanding debt is the balance still owed. Quick assets include liquid savings. Detailed entry sums bank savings and cash, fixed deposits, stocks and mutual funds, EPF, PPF, gold and jewellery, property and other assets. Blank detailed amounts count as zero. Only explicitly earmarked portions of bank savings and cash, fixed deposits and other assets count towards emergency savings. Each portion is limited to its balance. Switching modes preserves separate drafts and uses only the active one.

**Edge cases.** A deficit or negative net worth retains its sign. Income allocation plots positive amounts and flags a deficit separately. Zero income makes income ratios unavailable. Zero commitments make coverage and a months-based target unavailable. A positive fixed target still works. Progress can exceed 100%, with the bar capped and the gap floored at zero. Undefined results display **N/A**.

### Illustrative Financial Health Score

Each row scales linearly between its endpoints. Clamp each component to its weight, sum the unrounded points and round the total once to the nearest integer.

| Component | Weight | How points accrue |
| --- | ---: | --- |
| Potential savings rate | 20 | Zero at 0% or below, full at 20% or above |
| Monthly cash flow flexibility | 10 | Zero at 0% or below, full at 10% or above |
| Emergency coverage | 30 | Five points per month up to six months |
| EMI-to-income | 25 | Full through 10%, falling to zero at 50% |
| Debt-to-assets | 15 | Full with zero debt, falling to zero when debt equals or exceeds assets |

A negative surplus zeros **both** savings and flexibility points. Zero assets and zero debt earn all 15 debt points. Positive debt with zero assets earns none. Missing required data, zero income or undefined coverage yields **N/A** for the overall score.

The personal target defaults to six months. Changing it affects goal progress and insights only. Both current and projected scores always use the fixed six-month benchmark.

Potential savings includes unallocated cash, which also drives flexibility. These measures overlap and neither verifies actual savings. The model is illustrative and unvalidated. It relies on self-reported values and offers no credit rating, professional assessment or product recommendation.

### Insight rules and scenarios

Insights prioritise deficits, positive debt at or above asset value, EMIs consuming at least half of income and reserves below one month. They explain cash left after investments, allocation, loan burden and the personal reserve gap separately from the scoring benchmark. These rules describe the entered month and cannot predict future costs or income.

| Preset | Starting change |
| --- | --- |
| Career Switch | Salary +20% |
| Relocation | Essentials and lifestyle +20% each, including custom costs once |
| Change in Investments | Monthly investments +25% |
| Temporary Income Loss | Salary set to zero |

Projections hold asset balances, liquid reserves and outstanding debt constant. A months-based goal follows projected commitments. A fixed INR goal stays unchanged. The simulator recalculates the same metrics and score without saving projected values.

### Privacy and compatibility

Financial records stay in **unencrypted LocalStorage** for this browser profile and site origin. Anyone with access to that profile may see them. Clearing site data removes them. There is no account sync, analytics or financial data upload.

| Key | Contents |
| --- | --- |
| `finsight.inputs.v1` | Original manual inputs and optional custom expenses. Valid v1.0 records work without custom categories |
| `finsight.assets.v1` | Active mode and detailed draft. Older records start in quick mode without redistributing assets |
| `finsight.emergencyGoal.v1` | Selected personal goal mode and value. Missing or invalid preferences default to six months |

### GitHub Pages

The [Pages workflow](.github/workflows/pages.yml) runs on pushes to `main` or manual dispatch on `main`. GitHub Actions installs locked dependencies, runs unit tests and ESLint, builds with the [Vite production base](vite.config.ts) of `/finsight/` and deploys the `dist/` artifact to GitHub Pages. Browser regressions run separately. Feature branch commits do not deploy.

## Testing and quality assurance

| v1.1 check | Verified result |
| --- | --- |
| Node unit tests | 49/49 passed, including a cross-check of 1,080 fictional financial combinations |
| Playwright in Chrome | 8/8 passed, covering onboarding, validation, migration, editing, demo isolation, goals, scenarios, failed saves, charts and help |
| Static checks and build | ESLint, TypeScript compilation and Vite production build passed |
| Responsive layout | Tested at 320, 375, 768, 1024 and 1440 CSS pixels |
| Automated accessibility review | Zero violations detected across tested states |

**Limits of verification.** Viewport checks in Chrome leave cross-browser and physical mobile device testing open. Automated checks and keyboard tests cannot establish screen-reader usability. Manual screen-reader testing remains outstanding. The financial checks verify the implemented arithmetic. They do not validate the scoring model or secure unencrypted browser storage.

## Future roadmap — v1.2

- Combine multiple editable life decisions in one projection.
- Simulate home, car, education and other loans.
- Explore a detailed liability breakdown.
- Download financial reports as PDFs.
- Expand accessibility and cross-browser coverage and improve performance.
