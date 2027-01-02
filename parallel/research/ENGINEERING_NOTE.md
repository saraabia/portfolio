# PARALLEL: engineering & methods

## 1. What is actually rendered

- 2 fully navigable simulated digital cities. Each is generated from the same fixed spatial grid and the corresponding paid-media allocation; there is no GIS claim or reproduction of a real city's street addresses.
- 882 candidate parcels across both islands (21×21 per world). Streets, a protected central plaza and six service nodes determine which parcels can host buildings. Each building's height, light intensity, district and setbacks are deterministic functions of its parcel seed and channel spend share. Approximately 6,840 distinct triangles compose the opaque scene, in addition to vector paths and particles; the exact geometry count may change with policy.
- Procedural facade windows (GLSL for browsers with WebGL, bilinear projected polygons for the CPU fallback). Cameras and projections are genuinely 3D, not a sequence of static mockup images.
- Six lifecycle landmarks per world: reached, engaged, joined, tested, activated and renewed. Tower labels and selected-stage explanations are computed from `simulate()`.
- Rotating double helix at the fulfillment core, service-flow motion, synthetic encounter traffic and channel satellites. Particle densities express aggregate expected throughput; no individual real records or life histories are visualized.
- Orbit, zoom, camera presets, mobile world switching, cinematic flythrough, PNG capture, day 0–365 scrub and aggregate export.

### Rendering architecture

`renderer.js` builds a Float32Array of world-coordinate vertices with per-vertex colors, normals, UVs and shader tags. Its custom WebGL vertex/fragment programs shade architecture and synthesize window activation. Animated paths and additive light particles use separate vector passes. For browsers that deny a WebGL context, a **real software 3D projection and depth-sorted polygon renderer** draws the same vertices on Canvas 2D, including perspective camera movement and facade windows. No Three.js, Blender, third-party CDN, external image texture, tracker or GPU install is required. This is an intentional self-contained engineering choice, not a claim to use a framework we did not use.

## 2. The counterfactual economics model

Population `N=24,000`. Each fictional profile has one of three arbitrary marketing intent classes, a synthetic pricing-region flag and a fixed organic conversion probability `p0`. For channel `j`, spend `b_j`, affinity `a_ij`, reach `r_j` and saturation scale `tau_j`:

```
exposure_ij = clamp(r_j * (1 - exp(-b_j / tau_j)) * a_ij, 0, 0.95)
lift_i = (1-p0_i) * [1 - PRODUCT_j(1-exposure_ij*channel_lift_ij)]
p_purchase_i = p0_i + lift_i
net_incremental_contribution = SUM_i[lift_i * E(net contribution per member_i)]
                               - total media spend - capacity penalty
```

The customer value accounts for subscription revenue, illustrative refunds, fulfillment costs, support, possible add-on contribution and discounted first renewal. The modeled rates and amounts are **invented**. The generator uses no diagnosis, health measurement, or actual Superpower finances. `src/engine.js` exposes deterministic simulations and optimization, and `src/server.js` exposes optional **localhost-only** aggregate JSON endpoints.

Two worlds have the **same synthetic profiles and assumptions**. Only `b_j` changes. This is a structural model comparison, not a randomized real-world counterfactual.

## 3. Procurement and budget rules

Monthly total is exactly $43,000. `normalizeBudgets` repairs a channel-slider change by proportionately redistributing other channels subject to 4% minimum / 55% maximum limits. `optimize` implements sequential feasible local transfers in step sizes 2800, 1400, 700, 350, 175 dollars. It is a **local search**, not a globally optimal allocation proof. Candidate moves that breach the service-throughput ceiling are rejected.

`src/bid_policy.js` moves money from the channel whose next dollar earns least to the one whose next dollar earns most, in $100 steps, at most 12% per channel, and always spends exactly $43,000. Each line is labeled `EXPERIMENT_ONLY` because no channel has verified real incrementality.

## 4. Attribution and geo study

Model platform claims are estimated with overlapping channel expected exposures; unique touched purchasers include incremental conversions (by construction) plus exposed organic buyers. The observed touch count can differ from the modeled causal effect. No individual user identity or click ID is created or transmitted.

The eight matched fictitious geo-pairs use a simple pre-post DID with a deterministic shock and a bootstrap over **eight** pairs. Over 3,000 repeats it finds the modeled change about 13% of the time and overstates it about 2.7 times when it does, which the page now says. A live geo test would require appropriately powered, pre-registered regions and specialized design software such as [GeoLift](https://facebookincubator.github.io/GeoLift/).

## 5. Leak-safe ML validation

`src/export_population.js` exports the precise 24,000 generated profiles and their **default-policy purchase probabilities**. `analytics/ltv_pipeline.py` samples a fictional realized member population from those same probabilities and generates billing/service transactions and early features. The supervised target is 400-day economic contribution. Inputs use **day-30 and earlier** events; future refunds and renewals appear in the target only.

A chronological split holds out the last 22% of **fully matured** 400-day cohorts. The `HistGradientBoostingRegressor` is compared with the training-mean predictor; a test explicitly flips hidden future events and confirms no feature changes. The resulting MAE is reported on the fictional distribution only. It is neither calibrated production uncertainty nor proven clinical/commercial signal.

## 6. Safeguards and evidence

- The optional HTTP service accepts only `budgets` and `capacity`; rejects unknown health fields; binds to localhost and is **not** production secure.
- No live campaign spend, ad platform write, first-party customer identifier, biomarker or diagnosis integration.
- Source files, README, synthetic audit ledger, synthetic population export, trained model validation JSON, aggregate-only SQLite views and executable tests are provided.
- The entire browser experience is rebuilt from editable sources with `python build.py` and works by double-clicking one HTML file offline.
- WebGL is optional: Canvas2D fallback draws genuine 3D perspective geometry but may be slower, especially on mobile.

## 7. What would make this production ready?

Independent validation of retention and purchase response curves, an immutable finance ledger and schema versioning, actual confidence-bounded geo lift, identity/consent audit, authorization and rate limiting, API integration tests, background job queues, observability and staged access controls. None of that is implied by the visual polish. The app is an **engineering research environment**, not a real-time decision authority for Superpower.
