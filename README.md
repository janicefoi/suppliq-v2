# Suppliq

**An AI-assisted ERP for retail and wholesale businesses.**

Point of sale, inventory, procurement, multi-branch stock transfers, customer credit and expenses in one system, with a separate Python service that layers demand forecasting, reorder optimisation, anomaly detection and cash flow projection on top of the same data.

<p align="center">
  <a href="https://suppliq-v2.vercel.app/login?demo=true"><b>→ Open the live demo</b></a>
  &nbsp;·&nbsp;
  <a href="#the-ai-layer">The AI layer</a>
  &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a>
  &nbsp;·&nbsp;
  <a href="#engineering-decisions">Engineering decisions</a>
</p>

<p align="center">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-14_App_Router-000000?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="FastAPI" src="https://img.shields.io/badge/Python-FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="Claude" src="https://img.shields.io/badge/Claude-Opus-D97757?style=flat-square&logo=anthropic&logoColor=white">
</p>

The demo link signs you straight in as an admin on a seeded organisation: Meridian Electronics Ltd, two branches, nine months of trading history. The ordinary form works too, with `demo@suppliq.com` / `demo1234`.

**Where to look first.** The [product classification page](https://suppliq-v2.vercel.app/insights/abc) shows both halves of the system at once: the Python service scoring every item on revenue contribution and demand volatility, and Claude writing a specific recommendation for the riskiest ones. The **dashboard** carries per-branch revenue, credit exposure and low-stock alerts. **Point of sale** runs three price tiers with credit sales and a printable receipt. **Purchase orders** run a six-state lifecycle with supplier invoice matching.

---

## The problem

A retailer running two branches has the same four questions every week. Which items are about to run out? Which are tying up cash on a shelf? Is anything being stolen? Will there be enough money at the end of the month?

The data to answer all four already exists in any ERP. It sits in sales tables and stock logs, and almost no small business has the time or the statistical tooling to pull it out. Suppliq is an ERP that answers those questions itself, and explains the answers in language a shopkeeper can act on rather than a dashboard they have to interpret.

| | |
|---|---|
| **Scale** | 20 database models · 30 pages · 17 server-action modules · 17 AI endpoints |
| **Code** | ~27,000 lines TypeScript · ~5,000 lines Python |
| **Live** | [suppliq-v2.vercel.app](https://suppliq-v2.vercel.app) · Next.js on Vercel, Neon Postgres |
| **AI service** | [suppliq-ai.vercel.app](https://suppliq-ai.vercel.app) · FastAPI on Vercel's Python runtime |

---

## Architecture

Two services, two languages, one database.

```mermaid
flowchart TB
    B["Browser"]

    subgraph app["Next.js 14 · App Router"]
        MW["Middleware<br/>session · tenant scope"]
        RSC["React Server Components<br/>Server Actions"]
    end

    subgraph ai["FastAPI · Python 3.12"]
        OPT["Optimisation<br/>reorder · overstock · transfers"]
        FC["Forecasting<br/>demand · cash flow"]
        AN["Analytics<br/>ABC/XYZ · anomalies"]
        INT["Intelligence<br/>briefing · market · suppliers"]
    end

    DB[("PostgreSQL · Neon")]
    CL["Claude API<br/>narrative reasoning"]
    ST["Stripe"]
    CR["Vercel Cron · daily"]

    B --> MW --> RSC
    RSC -->|"reads and writes"| DB
    RSC -->|"internal HTTP<br/>shared secret · 25s timeout"| ai
    OPT & FC & AN & INT -->|"read · write forecasts"| DB
    OPT & FC & AN & INT -.->|"explanations only"| CL
    ST -->|"webhook"| RSC
    CR -->|"refresh demo · run forecasts"| RSC
```

**The Next.js app owns every business write.** The Python service reads the same Postgres directly and writes only to the `forecasts` table. That keeps the ownership boundary unambiguous and avoids building a synchronisation layer that would then have to be kept correct forever.

**Server Components by default.** Data fetching happens on the server, so no REST layer exists purely to feed the frontend. Client components appear only where interactivity demands them: the POS cart, dialogs and charts.

**The AI layer is optional by design.** Every call goes through one HTTP client with a uniform timeout, and connection failures surface as `unavailable` rather than thrown. If the Python service is down, the insight pages show an offline state and the rest of the ERP carries on. Nothing in the core product depends on it.

---

## The AI layer

Eleven service modules behind 17 endpoints. One design rule runs through all of them:

> **Claude explains the numbers. It never computes them.**

Every figure shown to a user comes from deterministic arithmetic over that user's own data: an exponential moving average, a coefficient of variation, an economic order quantity. Claude receives those computed figures and turns them into a sentence worth acting on. A language model cannot quietly invent a reorder quantity, and when the API is unavailable the numbers still render without it.

### Optimisation

<details open>
<summary><b>Reorder point and economic order quantity</b> · <code>GET /optimize/reorder/{org}</code></summary>

<br>

Computes, per item and branch, when to reorder and how much to buy.

```
ROP = average_daily_demand × lead_time_days × 1.5
```

The 1.5 factor is deliberately simple safety stock: full lead-time demand plus a 50% buffer. Lead times come from the supplier's actual purchase order history rather than a configured guess.

```
EOQ = √(2DS / H)     S = order_cost_ratio × unit_cost
                     H = holding_cost_pct × unit_cost
```

Expressing both costs as ratios of unit cost keeps the formula currency-agnostic, which matters in a multi-tenant system where one organisation trades in GBP and the next in KES.

Results are ranked by urgency, and each carries a Claude-written line explaining why this item and why now.

The documented upgrade path is a proper service-level model, `safety_stock = Z × σ_demand × √lead_time` with Z = 1.65 for 95% service, which needs per-item demand variance that accumulates as forecast history builds.
</details>

<details>
<summary><b>Overstock detection</b> · <code>GET /optimize/overstock/{org}</code></summary>

<br>

Flags items where `current_stock > average_daily_demand × 60`, then quantifies the consequence:

| Output | Meaning |
|---|---|
| `days_of_cover` | How long current stock lasts at the current rate |
| `excess_units` | Units above the 60-day threshold |
| `capital_tied` | Excess units × unit cost, in the organisation's currency |
| `turnover_rate` | Annualised turns, `365 / days_of_cover` |
| `severity` | severe (>120d), high (>90d), medium (>60d) |
| `markdown_suggestion` | A discount percentage and the resulting retail price |
| `transfer_suggestion` | The nearest branch where the same item sits below its reorder point |

Items without a forecast fresher than 48 hours are skipped rather than guessed at.
</details>

<details>
<summary><b>Inter-branch transfer recommendations</b> · <code>GET /optimize/transfer-recommendations/{org}</code></summary>

<br>

Matches a branch holding excess against a branch at risk, and quantifies both sides of the benefit: capital freed at the source, and an emergency reorder avoided at the destination.

The source threshold here is 30 days of cover, deliberately lower than the 60 days used for overstock detection. A branch with 35 days of stock is not overstocked in any absolute sense, but it can still rescue a branch sitting on three days. Each item and destination pair yields at most one recommendation, always from the source with the most excess.
</details>

### Forecasting

<details>
<summary><b>Demand forecasting</b> · <code>POST /forecast/demand</code> · <code>POST /forecast/run-all</code></summary>

<br>

Pulls 90 days of daily sales per item and branch, applies single exponential smoothing (α = 0.3), and writes a predicted demand and confidence score to the `forecasts` table.

Confidence is banded by how much history supports the estimate:

| Band | Condition |
|---|---|
| High (0.85+) | 60 or more days of consistent history |
| Medium (0.60 to 0.85) | 30 to 60 days, or a noisy series |
| Low (below 0.60) | Sparse data, new items, high variance |

Every forecast is stamped with a model version (`v0.1-ema`), so when the algorithm changes the application can tell which rows came from the old one. The documented upgrade path is SARIMA, then Prophet, as data accumulates.
</details>

<details>
<summary><b>30-day cash flow projection</b> · <code>GET /forecast/cash-flow/{org}</code></summary>

<br>

Combines three independently derived streams:

1. **Projected revenue.** Demand forecasts × retail price per item and branch, falling back to a 30-day rolling average where no forecast exists yet. The response reports which method was used, so the number is never silently weaker than it looks.
2. **Expense run rate.** The last 30 days of actuals per category, carried forward unchanged.
3. **Purchase commitments.** For every item at or below its reorder point, the cost of restocking to twice the reorder point, priced at wholesale.

Net cash is revenue minus expenses minus purchases, and Claude adds a three-sentence CFO-style commentary on what the projection implies.
</details>

### Analytics

<details open>
<summary><b>ABC / XYZ classification</b> · <code>GET /analytics/abc-xyz/{org}</code> · <a href="https://suppliq-v2.vercel.app/insights/abc">see it live</a></summary>

<br>

Scores every item on two independent axes and crosses them into a nine-cell matrix.

**ABC, by cumulative revenue contribution (Pareto).** A is the set of items whose cumulative revenue reaches 80%, B the next band to 95%, C the remainder.

**XYZ, by demand variability**, using the coefficient of variation (standard deviation ÷ mean):

| Class | CV | Demand |
|---|---|---|
| X | below 0.5 | Stable and predictable |
| Y | 0.5 to 1.0 | Moderately variable |
| Z | 1.0 and above | Erratic or sporadic |

Items with too few weeks of history to compute a trustworthy CV are classified Z rather than omitted, which is the conservative choice: treat the unknown as volatile.

The combined class drives strategy. `AX` is high revenue and stable, so hold it tightly. `AZ` is high revenue and erratic, the genuine stockout risk, and the one class that earns individual Claude attention. `CZ` is low revenue and erratic, a discontinuation candidate.

Because those letters mean nothing to a shopkeeper, the interface never shows a bare class code. Every row carries a sentence built from that item's real figures, for example: *"Earns £233,360 (6.9%) and demand is hard to predict. Your biggest stockout risk, with £137,060 in stock now."*
</details>

<details>
<summary><b>Anomaly detection</b> · <code>GET /anomalies/{org}</code></summary>

<br>

Three detectors over three different tables.

**Sales spike or drop.** An item and branch is flagged when its average daily sales over the last 7 days reaches 3× (spike) or falls to 0.3× (drop) of the 30-day baseline, provided the baseline has enough distinct selling days to be meaningful.

**Stock shrinkage.** Items whose stock fell through a manual adjustment rather than a sale or a transfer, read directly from `stock_logs`, the immutable audit trail. This detector is the practical payoff of logging every stock movement with a reason code: shrinkage is detectable precisely because an unexplained decrease is structurally distinguishable from a sale.

**Expense outliers.** A category whose spend over the last 30 days reaches twice its monthly average across the preceding 60 days.

Claude explains each anomaly and proposes one action. A separate fast path skips Claude entirely and returns only counts, which is what the navigation badge calls, so a badge never waits on an API round trip.
</details>

### Intelligence

<details>
<summary><b>Weekly briefing</b> · <code>GET /intelligence/weekly-briefing/{org}</code></summary>

<br>

A Monday morning digest assembled from the top three stockout risks, the most severe anomaly of the week, the supplier with the longest average lead time, and one specific operational recommendation.

Claude writes it as flowing prose rather than bullets, on the grounds that an owner reads a paragraph and skims a list. Results are stored one row per organisation per week, and the endpoint is idempotent: re-calling it returns the cached briefing unless regeneration is forced.
</details>

<details>
<summary><b>Market prices, currency and supply chain news</b> · <code>GET /intelligence/*</code></summary>

<br>

Commodity and FX rates via Alpha Vantage, supply chain headlines via NewsAPI scored by Claude for relevance to the organisation's actual inventory, and supplier scoring on lead time reliability and price stability.

These need third-party API keys that the public demo does not set, so each degrades to an empty state rather than failing. The code path is complete; the keys are a deployment choice.
</details>

---

## Engineering decisions

The choices that shaped the codebase, and the reasoning behind them.

**Multi-tenancy is enforced at every query, not by middleware.** Every table carries `organizationId`, and each server action derives it from the session rather than accepting it from the client. Mutations re-verify ownership before writing, so a guessed ID fails at the data layer instead of relying on a route guard being present. Branches form a second scope: non-admin users only ever see their own branch's data.

**Money operations are atomic.** A sale writes the sale record, decrements stock across line items, writes stock log entries, and updates the customer's credit balance. Any of those failing alone would corrupt the books, so they run in a single `prisma.$transaction()`. The same holds for recording a payment, receiving a purchase order, dispatching a transfer and voiding a receipt.

**Prices are snapshotted, never referenced.** `SaleItem.unitPrice` stores the price at the moment of sale, so changing an item's price tomorrow does not silently rewrite last month's receipts or last quarter's revenue.

**Every stock movement is an immutable log entry.** Sales, voids, purchase receipts, transfers in and out, and manual adjustments all write a `StockLog` row with a reason code and a reference. Current stock is therefore explainable rather than merely present, and as noted above, that is the only reason shrinkage detection is possible at all.

**Authorisation is checked server-side, twice.** Roles (cashier, manager, admin) gate pages, and the same checks repeat inside the server actions. No client-side role logic decides access. Plan gating is a separate axis layered on top, so a downgrade closes features without touching the role model.

**Subscription state refreshes without forcing re-login.** Plan lives in the JWT for cheap access, but a Stripe webhook can change it at any moment, so the JWT callback re-reads plan and currency from the database every five minutes.

**The service boundary is authenticated with a shared secret.** Every AI endpoint takes an organisation id in its path and returns that tenant's books, which is fine while the service is reachable only from the Next.js app and dangerous the moment it is on the public internet. A header secret, compared with `hmac.compare_digest` so the comparison does not leak through timing, establishes that the caller really is the application. Its limitation is documented in the code and repeated under [Roadmap](#roadmap).

**Claude calls are parallelised and cached.** Generating reasoning for two dozen reorder recommendations sequentially took roughly 72 seconds, well past any sensible page timeout. Moving the calls out of the loop into `asyncio.gather` behind a semaphore, with a 30-minute per-organisation cache, brought it to about 9 seconds.

**The scheduler had to leave the process.** Forecasts originally ran on an in-process APScheduler, which assumes a long-lived server. Serverless gives each request its own short-lived process, so the job became an HTTP endpoint that a daily cron calls. That one change is what made hosting the AI service on a free tier possible at all.

**Operational tooling is part of the project.** Deploying this surfaced a class of problem that only exists in production:

| Command | What it does |
|---|---|
| `doctor` | Checks environment variables, database reachability, whether the schema is applied, and whether the demo account is intact. Runs against local or, given a remote URL, production. |
| `db:push-prod` | Applies the schema to a remote database without editing `.env`, normalising the shell-quoting artefacts that otherwise surface as an opaque Prisma `P1013`. |
| `db:seed-prod` | Runs all five seed scripts in dependency order against an explicitly named remote database. Refuses to run against localhost. |
| `db:shift-dates` | Rolls the seeded demo history forward so it always ends today. Idempotent and transactional. |

**The demo keeps itself current.** Seeded data goes stale the moment it stops being reseeded, and a demo showing no sales for three days is worse than no demo. A daily cron rolls the entire sales history forward so the newest sale always lands on today, then triggers a forecast run. Whoever opens the link sees live figures, whatever day they arrive.

---

## Features

<details>
<summary><b>Point of sale</b></summary>

Debounced branch-scoped item search by name or SKU. Three price tiers per item (retail, wholesale, special) with the cart repricing instantly on switch. Customer attachment, paid or on-credit payment, discount input with live change calculation. Server-side stock validation before commit. Printable thermal receipt with receipt number, itemised lines, VAT breakdown and QR code.
</details>

<details>
<summary><b>Dashboard</b></summary>

Admin view shows system-wide totals plus per-branch cards: today's revenue, sales count, outstanding credit, low-stock alerts, a 7-day revenue chart, top items and top debtors. Manager and cashier views narrow to their own branch.
</details>

<details>
<summary><b>Inventory</b></summary>

Item records with SKU, category, supplier, three price tiers, cost price, lead time and reorder point. Per-branch stock quantity and low-stock threshold. Soft delete preserves history. CSV import with per-row validation and a skipped-row report.
</details>

<details>
<summary><b>Purchase orders</b></summary>

Six-state lifecycle (draft, sent, confirmed, partial, received, cancelled) supporting partial deliveries. Supplier invoice matching on every order with its own status track, payment recorded against the invoice, and a payables summary by status and supplier.
</details>

<details>
<summary><b>Stock transfers</b></summary>

Branch-to-branch movement with a four-state lifecycle. Dispatch writes a `TRANSFER_OUT` log, receipt writes `TRANSFER_IN`, giving a full audit trail of both legs.
</details>

<details>
<summary><b>Customers and credit</b></summary>

Credit balance tracking that rises on credit sales and falls when payments are recorded, as one atomic operation. Customer detail shows full purchase and payment history, with a printable account statement.
</details>

<details>
<summary><b>Suppliers, expenses and reports</b></summary>

Supplier records with sourced items, order history and total spend. Operating expenses by category, branch-scoped or organisation-wide. Sales report with CSV export, P&L and stock movement reports, and admin-only receipt voiding that restores stock atomically.
</details>

<details>
<summary><b>Administration</b></summary>

Employee accounts with role, branch assignment, activation and password reset. Branch management. An immutable audit log of sales, voids, stock movements, order changes, logins and credit payments. Organisation settings for currency, VAT rate, timezone and tax number, flowing through to receipts and documents.
</details>

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend and backend | Next.js 14 App Router, React Server Components, Server Actions |
| Language | TypeScript in strict mode |
| Database | PostgreSQL 16 on Neon, Prisma ORM |
| Auth | NextAuth v5, JWT sessions, role and plan claims |
| Billing | Stripe Checkout and webhooks |
| AI service | Python 3.12, FastAPI, asyncpg |
| Reasoning | Claude Opus via the Anthropic SDK |
| Hosting | Vercel for both services, Vercel Cron for scheduled work |

---

## Roadmap

The core ERP is complete and deployed, and the AI layer is live in the public demo. What comes next, in priority order:

1. **Automated test coverage**, starting with the money paths: VAT extraction, credit balance arithmetic, void-and-restore and reorder point calculation. Those are the places where a silent error is most expensive.
2. **CI** running typecheck, lint and tests on every push.
3. **Scope the service boundary per tenant.** The shared secret proves the caller is the Next.js app, but it does not prove which organisation is being asked for, so a leaked token would expose every tenant rather than one. Signing the organisation id into a short-lived token is the correct fix, and the limitation is documented in the code rather than left for someone to discover.
4. **A proper safety stock model**, replacing the 1.5 multiplier with `Z × σ_demand × √lead_time`, once enough forecast history exists to estimate per-item variance.

---

## Author

**Janice Ngugi**
[GitHub @janicefoi](https://github.com/janicefoi)

Suppliq is a commercial product in development. The source is published for review and is not licensed for reuse or redistribution.
