# Merchant Growth Review

An independent application work sample by Sara Abia for TikTok Shop's **Category Management Project Intern (US Operation), 2027 Start**, job A25635A.

**All merchants, data and example diagnoses are fictional.** This is not a TikTok product, a client engagement, an integration, or an analysis of TikTok's business. No account access, live platform data, real customer information, or sales uplift is claimed.

Intended live URL: https://saraabia.com/merchant-review/

## The business question

Where should a category team focus its next investigation when the total hides opposing merchant movements?

Across the six invented merchants, gross merchandise value moves from **$259,900 to $260,440**: just **+$540**. Three merchants nevertheless decline by a combined **$24,500**, offset by growth elsewhere. The review orders merchants by absolute GMV change, largest decline first. It also flags a growing merchant whose 28-day refunds increase, so the queue is not a claim that top-line sales are the only objective.

The default decision memo invites the reviewer to inspect a merchant, examine traffic/conversion/basket value, request missing evidence and assign a next action. The memo is proposed reasoning. No intervention or user study has been conducted.

## Dataset and definitions

- **84 merchant-day rows:** six fictional merchants, two categories, fourteen days.
- **Equal seven-day periods:** baseline November 2–8, 2026; current November 9–15, 2026. These are two observation windows, not an established trend.
- `sessions`: invented merchant shopping sessions. Each order is attributed to one of those sessions in this simplified case. A session records at most one order.
- `orders`: placed orders in the order-date cohort.
- `gross_sales_cents`: this exercise's gross product-sales value, labelled GMV in the interface. Shipping, taxes and cancellations are not modeled. Refunds are separate. This is **not a claim about TikTok's official GMV definition**.
- `refunded_orders_28d`: number of placed orders in that cohort with a full refund within 28 days. The synthetic case uses full-order refunds; each order is counted at most once.
- `refund_value_28d_cents`: the corresponding merchandise refunds. Every cohort has the same 28-day observation window; all are mature by December 13, 2026.
- `stockout_sku_days` / `tracked_sku_days`: unavailable product-day observations divided by all tracked product-day observations. Each merchant has ten tracked SKUs per day. This is not demand-weighted and does not estimate lost sales.

All currencies are USD. Integer cents avoid currency aggregation errors. Displayed bridge amounts are rounded to whole dollars, so displayed components can differ from the displayed total by a dollar; the unrounded components reconcile.

## Calculation choices

**Weighted conversion** = summed orders / summed sessions. **Basket value (AOV)** = summed gross product sales / summed orders. **Refund-order rate** = refunded orders within 28 days / placed orders in those same cohorts. **Refund-adjusted merchandise value** = gross product sales minus cohort refunds; it is not accounting revenue or contribution margin.

Never average merchant conversion percentages without weighting. When a denominator is zero, the output is unavailable. A merchant with sessions but no orders has measured 0% conversion, but no observed AOV. The new merchant's GMV percentage change and three-factor bridge are therefore unavailable, not infinite or fabricated.

For comparable positive-order periods, GMV = sessions × conversion × AOV. The sequential bridge is:

1. Traffic: `(S1 − S0) × C0 × A0`
2. Conversion: `S1 × (C1 − C0) × A0`
3. Basket value: `S1 × C1 × (A1 − A0)`

These components sum to `GMV1 − GMV0`. **This is an order-dependent accounting decomposition, not causal attribution.** Choosing a different order allocates interaction effects differently. Aggregate conversion/AOV changes can also reflect merchant mix. Stockouts, refunds, traffic sources, paid support, product mix and promotions require additional investigation.

## SQL and reproducibility

`analysis.sql` uses a merchant-dimension **JOIN**, **CTEs** for daily rows, weekly aggregation, rates and prior values, **LAG** for the prior-period GMV, and **ROW_NUMBER** to order review priorities. Missing denominators are handled with `NULLIF`. Only equal windows and one row per merchant/day are accepted by the Python validator.

Run with Python 3 and Node.js; no external packages or network access are required:

```sh
python build_data.py
python -m unittest -v test_analysis.py
node test_engine.mjs
```

`build_data.py` deterministically generates `synthetic_merchant_daily.csv`, runs SQLite in memory, and writes `analysis.json` plus the browser's `data.js`. The web UI recomputes filtered weighted metrics from those weekly results. To preview locally, serve this folder with `python -m http.server 8000` and open the localhost URL. A local HTTP server is needed for ES modules; double-clicking the HTML file may be blocked by browser file-origin rules.

## What the case shows

| Fictional merchant | Observed signal | Investigation, not a causal finding |
|---|---|---|
| Sunday Home | Largest absolute GMV decline; traffic falls while conversion holds | Review source-level reach and campaign calendars |
| Halo Curl | Conversion falls while traffic grows; more stockout exposure | Segment by SKU and in-stock status, then check audience and listing changes |
| Dew Lab | Traffic grows, AOV falls, conversion holds | Decompose discounts, units per order and SKU mix; obtain margin data |
| Loop Kitchen | GMV grows with traffic and conversion | Confirm comparability and repeatability before scaling |
| Soft Sleep | Gross GMV grows but refund-adjusted value declines | Inspect refund reasons, SKU concentration and fulfillment batches |
| New Leaf Body | No baseline orders, then initial sales | Build a usable baseline; avoid percentage-growth claims |

The UI includes category and merchant filters, the priority table, a GMV bridge, evidence/check/action memos with proposed owners, and a CSV export of the selected review.

## Useful interview discussion

- Why review dollar declines before percentage declines? Absolute declines show the observed commercial scale; percentages remain useful context, particularly for differently sized merchants.
- Why not call the bridge a root-cause model? It explains arithmetic movement. Causal mechanisms need source/SKU evidence, comparable exposures and a suitable test.
- Why match refund windows? A newer order cohort has had less time to return; comparing unequal windows can create a misleading improvement.
- What would a real merchant decision need? Contribution margin, paid support, source and SKU mix, attribution rules, inventory detail, fulfillment records, comparable cohorts and stakeholder validation.
- What constitutes success for a follow-up? Pre-specify the primary metric and observation window, use conversion/margin/refund/inventory guardrails, and compare a suitable control or matched segment. No experiment has been run here.

## Source and scope

Role context: https://lifeattiktok.com/search/7714168246736210229

The posting combines merchant growth initiatives, performance tracking, data analysis and cross-functional project ownership. It supplied the **problem framing only**, not any dataset or company-specific metric definitions. `preview.svg` is an original illustrative preview card, not a screenshot of a production system.
