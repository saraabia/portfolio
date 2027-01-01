# What happens after the click?
## Independent market research behind PARALLEL · December 31, 2026

### Research question
**Where should a preventive-health subscription spend its *next* advertising dollar if the objective is incremental, serviced, contribution-positive members rather than platform-attributed purchases?**

The traditional paid media loop reports platform spend and credited conversions. That is insufficient for a product with both an upfront membership fee and a downstream fulfillment obligation. Membership has at least three economics: acquisition, service completion, and longer-term renewal contribution. PARALLEL constructs a digital twin that lets those three interact.

### Verified product facts (not model assumptions)

| Evidence | Public source | Relevance |
|---|---|---|
| Standard membership is $199 annually; NY and NJ are listed as $399 | [Superpower membership FAQs](https://superpower.com/faqs) | Geographic pricing changes contribution. A single nationwide customer value is not defensible without price-mix accounting. |
| Membership includes one baseline draw for 100+ biomarkers, a personalized plan, AI and on-demand care-team support | [Superpower FAQs](https://superpower.com/faqs) | Fulfillment and support should be treated as variable costs, not ignored after checkout. |
| The public website describes 2,000+ partner lab locations | [Superpower site](https://superpower.com/) | Fulfillment feasibility matters geographically; campaigns can stimulate demand faster than a service process can absorb it. |
| The site recently showed $179 holiday promotional pricing against a $199 standard | [Superpower site](https://superpower.com/) | Promo price is time-sensitive; PARALLEL deliberately uses **$199 regular** as the model's base and does not silently conflate sale and renewal prices. |
| Google designates some health content a restricted personalized-advertising category | [Google health ad policies](https://support.google.com/adspolicy/answer/16701855?hl=en) | No health-status targeting, clinical data upload or inappropriate derived sensitive audiences. |
| New adopters of offline conversion imports need Google's Data Manager API from June 15, 2026 | [Official Google Ads developer announcement](https://developers.google.com/ads/blog/posts/2026/05/changes-to-offline-click-conversion) | Any eventual attribution pipeline must plan for this API shift, account permissions and compliant data flows. |
| GeoLift provides a dedicated approach to designing and evaluating geo experiments | [GeoLift docs](https://facebookincubator.github.io/GeoLift/) | PARALLEL's eight-pair DID is a didactic example, **not a substitute for validated GeoLift design, power calculations, synthetic-control estimators, or a live study**. |

Where Superpower's promotional copy conflicts with an FAQ, the model does not assert every marketing page uses the same offer. No historical discount conversion data are available. This project is *not* an endorsement, clinical analysis, or company-commissioned work.

### Falsifiable economic hypotheses

**H1 — Marginal customers beat cheap customers.** Moving media money from a lower-intent, high-attribution channel to a high-incremental-margin channel improves net contribution even when reported last-touch CAC becomes less attractive.

**H2 — Service capacity changes the optimal mix.** A nominally high-return campaign can create economically or operationally infeasible draw demand. The optimizer must respect fulfillment capacity and never award a fictitious profit windfall for a member who cannot receive the included service.

**H3 — Early service completion predicts longer-run contribution.** At day 30, customers' onboarding and service milestones (where lawful to process) may improve out-of-time prediction of 400-day contribution over a constant-value rule. Actual magnitude must be measured on mature Superpower cohorts; the generated evaluation is an engineering test, not evidence of a business effect.

**H4 — Media-platform credit can exceed true incremental memberships.** Overlap and organic intent mean the same member can receive multiple attributed touches. The causal quantity is the outcome under paid media minus a plausible no-media counterfactual, estimated empirically through credible experiments.

### Practical production study design (not executed)

1. Agree a **business metric:** incremental contribution after spend, variable laboratory fulfillment, refunds, support and renewal margin. Include quality guardrails for scheduling and service completion.
2. Build a permissioned finance-to-marketing aggregate pipeline. Audit click windows, duplicate conversions, timezone and currency normalization; **keep lab test results and health conditions out of ad platforms**.
3. Train a 30-day behavioral LTV forecast using only matured cohorts with a forward-held-out evaluation. Report MAE and value bias separately for offer/geo/channel groups. Verify against a simple last-value and mean baseline.
4. Design a properly powered geo holdout with pre-period fit, stable matched markets, no treatment leakage and disclosure of experiment assumptions. Do not presume a short test settles year-two renewal LTV.
5. Estimate incremental value by channel. Convert to bid ceilings and budget allocations conservatively with uncertainty, payback, and constraints. Require staged human signoff before platform writes.
6. Monitor capacity and post-purchase experience. Roll back when CAC, refund, test completion, care throughput or drift guardrails breach.

### The original insight

**Growth at a preventive-care company is also a service network optimization problem.** Media can acquire more customers than a team can deliver for. The most useful growth analyst is not merely one who finds cheap demand, but one who can reconcile media measurement, unit economics and the actual customer promise. That is why PARALLEL's central architectural object is the fulfillment tower—not an ROAS leaderboard.

### Measured outcomes of this project (all synthetic)

- 24,000 fictitious economic profiles with the same default policy in two comparison worlds.
- Model-projected extra net contribution of about **$7,651/month** for the illustrated reallocation at the same **$43,000** spend. These are **outputs of chosen equations**, not measured external company performance.
- A distinct, data-consistent stochastic cohort sample drawn from the same 24,000 purchase propensities feeds a real scikit-learn out-of-time forecast. Its improvement over the baseline is present only on the generated sample and is shown with its actual holdout size.
- Eight fictitious geo pairs and 27 stress scenarios reveal how many different economic assumptions could materially change the decision. Their intervals are not confidence intervals for Superpower.

### Privacy & ad policy boundaries

**Never treat biological features, diagnoses, lab results or hidden health statuses as ad-targeting variables.** The simulator uses invented purchase intent categories and aggregate financial flows, not actual people. This does not establish legal compliance of a hypothetical deployment. A real project requires counsel, platform-specific policy review, data minimization, consent and separate controls on event transfers.
