# Live: https://saraabia.com/parallel/

**Start with the [bid desk](desk/): cost targets, keyword bids and test planning on one page. Live at https://saraabia.com/parallel/desk/**

# PARALLEL: A City of Consequences
### A cinematic 3D digital twin of acquisition economics, built as an independent Superpower Performance Marketing Analyst work sample

![Actual screenshot of the interactive 3D application](preview.jpg)

> **ALL COMMERCIAL DATA IS SYNTHETIC.** This project is independent of and not endorsed or commissioned by Superpower. The 24,000 generated fictional profiles, $43k fixed demonstration budget, marketing response curves, lab-cost assumptions, capacity scenarios, and all model returns are **not actual company records or measured performance**. There is no clinical data or live advertising access. No ad can be launched from the app.

## What is it?

**A playable, simulated city where changing the marketing budget physically changes the world.** Two complete 3D districts are built from the *same* hypothetical population. The left world uses a fixed baseline acquisition mix; the right uses your intervention. Skyscraper density, color and height encode allocation; illuminated paths connect six modeled customer journey landmarks; a huge rotating DNA helix rises from a fulfillment core that changes when laboratory capacity is breached. An entirely fictional economic simulation re-runs in response to every budget change.

This is not a 3D video or a Figma mockup. It is a working application with source code, rendering engine, analytics, tests, trained ML validation and API. It is also not a real operational model: invented business-response curves cannot establish true incremental returns.

### Launch immediately

**Open [the live standalone demo](https://saraabia.com/parallel/).** Alternatively, save `index.html` and double-click to launch offline; it contains no CDN dependencies. The analytic scripts below run locally and are not part of the website. Drag in the 3D environment to orbit and scroll to fly closer. On mobile, use A/B world selectors.

### Playable chapters

| Chapter | Interaction | What is computed |
|---|---|---|
| **The World** | Shift $43k between Google Search, Meta Broad, creators and contextual video. Try experimental presets or find a better feasible allocation. | Reruns fixed-population acquisition probabilities, cost-of-service margins, channel contributions and the exact-budget local optimizer. |
| **Invisible Sales** | Reveal claimed vs true incrementality; open attribution explanation. | Separates overlapping platform claims, deduplicated touched purchasers and synthetic incremental purchase lift. |
| **The Bottleneck** | Reduce hypothetical lab capacity; enter the 3D fulfillment core. | Flags demand above capacity and attaches service penalties. |
| **Causal Lab** | Activate 16 floating geo cells, run eight synthetic matched-pair tests. | How often this test finds the change (about 13% of runs) and how much it overstates it when it does (about 2.7 times). |
| **The LTV Lab** | Open the real trained-model validation report. | A scikit-learn 30-to-400-day contribution forecast, matured chronological holdout and leakage assertions based on the **same synthetic profile population**. |
| **The Research Film** | Start cinematic camera tour, enter immersive fullscreen scene, scrub the entire membership year and export a scene PNG. | Animated WebGL geometry and perspective projection, not pre-rendered visuals. |

## Representative technical evidence

- ~6,840 triangles in the base 3D scene, plus procedural window facades, orbital lab structures, thousands of moving city and lifecycle points, perspective projection and glowing path lines.
- WebGL shader rendering **and software 3D Canvas2D fallback** (useful in restricted browsers), without external script dependencies.
- 24,000 fixed fictional market profiles; an expected-value synthetic intervention engine with non-additive channel overlap and budget saturation.
- 4-channel fixed-spend allocator respecting 4%–55% channel share bounds and a fulfillment-throughput constraint.
- 27 hypothetical economic stress scenarios and 8 matched fictional geo pairs.
- **Real fitted gradient-boosted ML model:** 30-day inputs predict 400-day contribution. Actual out-of-time synthetic evaluation in `outputs/ltv_validation.json`. The achieved improvement is fictional-data performance and is **not a Superpower outcome**.
- SQL aggregate contribution view, reproducible finance reconciliation checks, localhost JSON API, strict schema/PII restrictions, and deterministic audits.
- Cost of the next member in each channel, beside the average. On the original allocation Meta averages $76 a member and the next one costs $208.
- Dry-run budget moves that always spend exactly $43,000. Keyword and ad set bids live in the [bid desk](desk/).

## Run every check

`Node.js 20+`, `Python 3.11+` and packages from `requirements.txt` only for predictive ML; the HTML file has no dependencies.

```bash
node tests/test_engine.js
node tests/test_api.js
node tests/test_bid.js
node src/export_audit.js
node src/export_population.js
node src/bid_policy.js
python analytics/build_warehouse.py
python analytics/audit.py
python analytics/ltv_pipeline.py
python tests/test_ltv.py
python build.py
```

Optional local API:

```bash
node src/server.js
# http://127.0.0.1:8088
# GET /api/health, POST /api/simulate, POST /api/optimize, POST /api/geo-test
```

API only accepts four nonnegative budget allocations summing to $43,000 plus a numeric `capacity`. No PII fields, individual health data or platform-write methods are accepted. It binds to localhost by default; **do not deploy it publicly without security hardening**.

## The idea behind the architecture

Superpower describes a regular $199 annual membership with a baseline blood draw, plans and support, and a $399 price in New York and New Jersey ([official FAQs](https://superpower.com/faqs)). A sale cannot be evaluated in isolation: a service business has to actually fulfill what it sold, then earn enough contribution for the next acquired customer to be worth acquiring. The 3D fulfillment core is the center of the world for that reason.

**PARALLEL's central hypothesis:** the next advertising dollar should follow *marginal, incremental contribution after service costs*, and the team must not treat a pixel-reported purchase as proven causal lift. The graphic spectacle is an interface for that decision.

Read: [Research & evidence](research/THESIS_AND_EVIDENCE.md) · [Technical method](research/ENGINEERING_NOTE.md) · [Connectors & deployment](research/CONNECTORS_AND_DEPLOYMENT.md)

## Transparency, limits, and production prerequisites

| Feature | Status |
|---|---|
| Procedural 3D cities and cinematic interaction | **Working** in offline HTML (WebGL or software 3D renderer) |
| Two synthetic counterfactual acquisition worlds | **Working** and deterministic |
| Budget optimizer, uncertainty stress and synthetic geo estimator | **Working** for invented response models |
| 30-day → 400-day LTV predictive ML with a forward holdout | **Actually trained and evaluated** on generated cohorts |
| SQL warehouse and audits | **Working** on aggregate generated records |
| Real Superpower purchases, finance costs, lab capacities, renewals | **Not available** |
| Real geo test / true incremental CAC | **Not measured** |
| Live bid changes, platform conversion uploads | **Intentionally disabled** |
| Production security, consent flows, compliance approval | **Not established** |

A credible pilot would require approved company data and permissioned ad-account integrations, privacy review and a staged read-only validation before any spend action. Google's restrictions on sensitive health targeting and the [June 2026 Data Manager API transition](https://developers.google.com/ads/blog/posts/2026/05/changes-to-offline-click-conversion) must be considered in actual system design.

### File map

```text
index.html               ← Full offline interactive 3D experience
app/renderer.js             ← Shader-based WebGL engine + perspective Canvas2D fallback
app/app.js                  ← UI controls, journey inspection, models and exports
app/style.css               ← responsive visual system
app/index.template.html     ← standalone builder source
src/engine.js               ← potential-outcomes economics + constrained budget search
src/bid_policy.js           ← experiment-only CAC/bid ceiling policy
src/server.js               ← localhost-only analytics JSON API
src/export_population.js    ← real ML uses same synthetic population as 3D worlds
analytics/ltv_pipeline.py   ← leakage-controlled real fitted ML / chronological holdout
analytics/build_warehouse.py, audit.py  ← SQLite aggregate reconciliation
warehouse/schema.sql        ← aggregated SQL economics ledger
outputs/                   ← actual screenshot evidence + generated audits
research/                  ← source citations, method and integration boundaries
tests/                     ← engine / API / ML / bid policy and browser interaction tests
build.py                   ← reproducible HTML one-file packager
```

**Decision statement:** the project is a serious, functional *research environment* with wholly simulated commercial inputs. It is meant to demonstrate engineering, causal judgment and creative systems thinking, not to imply access to Superpower's actual customers or produce deployable budgets from fictional numbers.
