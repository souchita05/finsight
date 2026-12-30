# FinSight changelog

## v1.1.0 — Unreleased

### Features and user experience

- Start at a welcome screen with guided entry, isolated demo access and an explicit choice to reopen saved figures.
- Lead with a personal snapshot and contextual insights. Move the score behind the headline metrics and explain its components without prominent judgement labels.
- Add up to three named Essential or Lifestyle expenses and a monthly cash flow summary.
- Preserve quick totals alongside an optional eight-category asset draft, allocation chart and explicit emergency portions.
- Set personal reserve goals in months or INR. Compare current and projected progress in the simulator.
- Add scenario cards and explanatory help for mouse, keyboard and touch.

### Calculation changes

- Include custom expenses once in outflows and projections. Include only essential custom costs in reserve commitments.
- Rename savings rate to potential savings rate. Split the former 30 points into 20 for potential savings and 10 for cash flow flexibility. A deficit zeros both.
- Use six months for the 30 reserve points independently of personal goals. Retain 25 EMI points and 15 debt points. Positive debt with zero assets earns zero debt points.
- Use the active asset mode throughout. Earmarked balances are already part of assets.

### Fixes and verification

- Preserve v1.0 manual entries, restore prior records on partial save failures and keep demo changes isolated.
- Preserve goal drafts when switching modes and avoid rounding a small remaining shortfall to 100% progress.
- Keep undefined ratios distinct from zero and display deficits separately from positive chart values.
- Extend regression coverage to 49 unit tests and eight Chrome journeys. See the [QA results](README.md#testing-and-quality-assurance).

## v1.0.0 — Tagged baseline

### Features and user experience

- Introduced a responsive INR dashboard with eight editable fields, fictional defaults, browser persistence and demo reset.
- Displayed six live metrics, income allocation, assets versus debt, emergency progress and rule-based insights.
- Compared four editable life scenarios against current figures without changing saved inputs.

### Calculations and fixes

- Calculated monthly surplus, savings and investment rates, EMI burden, emergency coverage and net worth in a shared TypeScript module.
- Weighted savings, emergency progress against the selected target, EMI burden and debt against assets at 30, 30, 25 and 15 points respectively.
- Handled negative balances and undefined ratios, improved input selection and corrected score rounding at half-point boundaries.

GitHub Pages automation was added on `main` after the v1.0.0 tag.
