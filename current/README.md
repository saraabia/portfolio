# CURRENT — independent customer communications lab

**Sara Abia · USC Annenberg / Warwick Data Science**

CURRENT explores how to translate technical products into clear, accurate, useful customer communications. It is an independent work sample, not an official Tesla product or campaign. No internal data, customer records, or proprietary systems are used.

## Review in 90 seconds

- **Creative:** open the Copy Studio and compare confidence-led and convenience-led drafts. Select a customer moment, channel and language, edit the copy and export a source-linked brief.
- **Growth:** open Lifecycle, simulate consent and customer-event decisions, then inspect the proposed measurement contract.
- **Analytics:** open Experiment and edit the two randomized sample counts; inspect the absolute and relative difference, approximate confidence interval, two-sided p-value and sample-size estimate.
- **Product/energy:** select Home charging or Home energy backup, then use Product Truth to inspect the supported claim, source and boundary.

Open `index.html` directly in a browser after downloading the file; no installation or server required. On a hosted copy, `?view=creative`, `?view=growth`, `?view=analytics`, `?view=energy` and `?view=product` open relevant review paths.

## Example experiment

Synthetic illustration, not actual Tesla performance:

| | A: Confidence | B: Convenience |
|---|---:|---:|
| Assigned | 6,000 | 6,000 |
| Guide completions | 330 | 390 |
| Rate | 5.50% | 6.50% |

Absolute difference: +1.00 percentage point; relative lift: +18.18%. Approximate 95% confidence interval: +0.15 to +1.85 percentage points. Two-sided p ≈ 0.021. A production decision would also require a pre-specified analysis horizon, actual guardrail data, practical impact assessment and review of targeting and instrumentation.

## Public product references

- [Supercharging and Trip Planner](https://www.tesla.com/support/charging/supercharging)
- [Tesla App for Wall Connector](https://www.tesla.com/support/charging/wall-connector/tesla-app)
- [Powerwall Backup Reserve](https://www.tesla.com/support/energy/powerwall/mobile-app/backup-reserve)

The prototype uses only public product documentation. Copy, customer event names, audience descriptions, creative assets and workflow design are speculative. Translations require local review. Automated flags do not establish factual accuracy.

## Validation and limitations

JavaScript syntax checked. Twelve logic checks using a simulated DOM passed on December 22, 2026: baseline rates, lift, p-value, invalid counts, empty counts, zero outcomes, consent suppression, support routing, energy and analytics entry points, localization review and absolute-claim flagging. These are not cross-browser visual tests. A real deployment would require browser/device proofing, accessibility testing, privacy review, delivery infrastructure and product/legal approval.

**Contact:** https://www.linkedin.com/in/saraabia/
