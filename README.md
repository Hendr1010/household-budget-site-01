# The Marlowe Ledger — Household Budget

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Hendr1010/household-budget-site-01/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Hendr1010/household-budget-site-01/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Entry for the make.fun bounty **best-household-budget-site-20261126-1457**: make the best household budget site.

The Marlowe Ledger is a working household budget site for a fictional family in Portland, Oregon. Every figure on it is derived from one ledger file (`app/data.js`): 47 November transactions and 43 October transactions, summed into category totals, so the dashboard, budgets and reports can never disagree. November 2026: $6,850 income, $4,105.37 spent, $1,900 saved (28% savings rate).

## What it does

- **Dashboard** — income, spent, saved and left-to-spend cards; a donut of spending by category; budget bars; recent transactions; written insights from the month's numbers; upcoming bills.
- **Transactions** — the full ledger with category filter and search, plus a working add-transaction form (new entries update every total, chart and budget bar at once, and are remembered in localStorage).
- **Budgets** — every category against its monthly budget, with editable budget amounts.
- **Goals** — four savings goals with progress bars and working contribute buttons.
- **Reports** — spent-vs-saved bars for Jul–Nov 2026, November by category, and what changed against October.

## How it runs

`main.ts` (Node 22, standard library only) copies `app/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored `buildDossier` from `vendor/makefun-frontend.ts`. The site itself is plain static files under `app/` — no build step, no network request, no framework. Serve it locally with `node serve.ts` and open http://localhost:8080.
