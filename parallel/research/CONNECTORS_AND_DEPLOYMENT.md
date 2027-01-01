# External connections / deployment roadmap

**No external plugin or account was required for the finished standalone film.** It is entirely offline. A public webpage requires a host (GitHub Pages, Netlify, Vercel, etc.), not an advertising connection. Only link or open the standalone HTML for a no-setup preview.

## Production research, only with company authorization

| Source | Needed for | Data minimization / permissions |
|---|---|---|
| Google Ads (and Data Manager API where appropriate) | Campaign spend, impression/click totals, bid and conversion diagnostics | Read-only OAuth scopes initially. Review 2026 Data Manager requirement for new offline-import implementations. No biomarker, diagnosis or health-attribute payloads. |
| Meta Ads Manager | Ad-set spend, placements, creative performance, aggregate geo test input | Read-only analytics first; verify business account eligibility, advertising standards and study permissions. |
| GA4 and/or product event warehouse | Funnel from visit to membership, draw scheduling and first-month engagement | Use pseudonymous, permissioned operational events where lawful; keep sensitive health content out of advertising platforms. |
| Finance / subscription ledger | Recognized purchases, refunds, payment fees, fulfillment costs, discounted renewal contribution | Prefer aggregate channel/cohort views, with reliable date and currency definitions. |
| Scheduling / laboratory operations | Capacity and completion guardrails | No lab results or test interpretations are needed. Only aggregate operational counts if approved. |

Supermetrics and Windsor.ai are available ChatGPT plugins for some marketing-data sources. They do not grant access to Superpower's ad accounts automatically; account-owner approval is essential. A real system should start with **read-only** analysis and staged signoff rather than changing bids based on a visually convincing but fictional model.

## Static deployment

1. Build `python build.py` (optional; the bundle is included).
2. Upload `PARALLEL_Interactive_3D.html` to any static host as `index.html`.
3. It needs no network API, npm install, credentials or backend. Browser-local downloads (capture PNG and decision CSV) work without a server.
4. For an actual API, run `node src/server.js` on localhost. Never expose this toy service to the internet without authentication, input hardening and rate limits.
