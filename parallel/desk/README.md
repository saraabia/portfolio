# PARALLEL bid desk

Live: https://saraabia.com/parallel/desk/

What can Superpower pay for a new member, and what should each keyword bid? This page answers both, and it reads a Google Ads keyword report or a Meta ad set report in the browser. Nothing is uploaded.

## What it does

| Question | Where | How |
|---|---|---|
| What is a member worth? | `src/engine.js` `memberWorth` | Price less card fees, labs and care, plus later payments weighted by a renewal curve and discounted 10% a year |
| What does a member cost on this keyword? | `estimate` | Each keyword borrows from its ad group, and each ad group from the account. How much is learned from the report |
| Should the bid move? | `decide` | Only at odds of 4 to 1 or better, never more than 20% at a time. Paused when it pays over twice the break-even price |
| Who deserves credit? | `warehouse/models/*.sql` | Clicks, orders and platform claims joined in DuckDB, with one credited click per order |
| How far can a renewal forecast be trusted? | `renewals/` | Fitted on the first 2 to 6 renewals of two real cohorts, scored on the years it did not see |
| Is this market test big enough? | `planTest` | Power for matched market pairs, before and after |
| How do changes reach Google? | `ads/google_ads_io.py` | Pulls a report and sends bids back. A rehearsal (`validate_only`) unless you pass `--live` |

## What the tests show

- Beta, t and test-power functions match SciPy.
- On 400 simulated accounts, the 80% cost ranges hold the true cost 78% of the time. Join-rate error is 22% lower than using raw rates.
- The test planner is within 3.5 points of a 6,000-run simulation on two designs.
- With two renewals seen, the forecast lands 9% below what Group A went on to pay, and a flat renewal rate lands 60% below. On Group B both are 27% low, so two renewals are not enough there.

## What is real and what is invented

Real: Superpower's public prices, Serpstat click prices for eight searches (January 2, 2027), and the renewal data from Table 1 of Fader and Hardie, *How to Project Customer Retention* (2007).

Invented: the sample ad account, the lab, care and support costs, and the share of members that ads caused. The Google Ads connector has been tested on request objects and a stand-in service, never on a live account.

## Run it

```bash
pip install -r desk/requirements.txt      # from the parallel folder
python desk/warehouse/generate_raw.py     # invented raw tables
python desk/warehouse/run.py              # SQL models and checks
python desk/renewals/validate_renewals.py
python desk/build.py                      # writes desk/index.html
node desk/tests/test_engine.js
python desk/tests/test_python.py
```
