# Market Lens — ACA competitive intelligence
Independent work sample by Sara Abia, created for the Oscar Health Competitive Intelligence Associate role (8484144). No affiliation with Oscar Health; no internal insurer data or claims.

## Explore
Open index.html in a modern browser, or serve this directory with `python3 -m http.server 8000`. The interface is responsive and dependency-free. No tracking, no external fonts, no API keys. All inputs stay on-device.

- **Market pulse:** 51 jurisdictions, 23,130,860 plan selections during the 2026 open enrollment period. Compare premiums and insurer participation, screen a market universe, drill into states and export a filtered dataset or decision brief.
- **Affordability lab:** sensitivity of a state-level net premium to a gross price and effective credit change. Effective credit = gross minus net at the population level; this is NOT recipient-level APTC. Fixed volume and mix; bounded credits. No causal enrollment, margin or claims forecast.
- **Plan comparison:** import normalized individual plan observations with an explicit matched cohort key (year, market, state, rating area, metal tier, age, tobacco); compare price, deductible and OOP max. The demo is explicitly fictional. Real rate/plan data must be supplied and validated separately.
- **Filing desk:** manual SERFF/state DOI evidence register for status, dates, tracking IDs, source links and notes; browser storage and CSV export. No live filings are bundled or automatically retrieved.
- **Evidence:** data dictionary, sources, join checks, reconciliation, CSVs, SQL and Python audit.

## Data lineage
| Input | Coverage | Source |
|---|---|---|
| oep.csv | 2026 OEP state-level plan selections, new/returning, average gross/net premium, APTC consumer count | CMS State-Level PUF, transcribed from the Healthcare Researcher CMS-derived table, retrieved 2026-12-10; [CMS](https://www.cms.gov/data-research/statistics-trends-reports/marketplace-products/2026-marketplace-open-enrollment-period-public-use-files), [table](https://healthcareresearcher.com/data/aca-marketplace-plan-selections-2026-by-state/) |
| participation.csv | 2025–26 average benchmark premium, parent-group insurer counts | [KFF benchmark](https://www.kff.org/affordable-care-act/state-indicator/marketplace-average-benchmark-premiums/), [KFF participation](https://www.kff.org/affordable-care-act/state-indicator/number-of-issuers-participating-in-the-individual-health-insurance-marketplace/) |
| data.js | Browser snapshot of the two CSVs | Same values, same grain |

Snapshot curated Dec 25, 2026. Raw CMS ZIPs could not be downloaded in the authoring environment; the normalized snapshot is not a direct ingestion. The raw plan and SERFF records are not present. CMS Plan Management [PUFs](https://www.cms.gov/marketplace/resources/data/public-use-files) and [SERFF Filing Access](https://filingaccess.serff.com/sfa/home/) are provided as sources for a subsequent plan-level study. There is no assertion of Oscar market share or approved rates.

## Reproduce the SQL
```bash
python3 audit.py
node test.js
```
No third-party packages. audit.py creates an in-memory SQLite database from the two CSV files, runs primary-key, join and reconciliation checks, and writes market_metrics.csv only if all checks pass. market.sql uses CTEs, joins, denominator guards, window functions, rank and cross-market percentage calculations. test.js verifies the shared JavaScript core using native Node assertions.

Market observations are joined at state grain, not plan or county. The benchmark is KFF's average second-lowest-cost silver premium; it is not directly comparable to the CMS average premium across all selected plans. Counts are OEP plan selections, not effectuated enrollment or membership. Insurer counts are parent group counts, not local network choice or shares. Differences in mix and state reporting windows limit causal conclusions.

## Plan import contract
The template is plan-template.csv. Required columns: year, market, state, rating_area, metal, age, tobacco, issuer, plan_id, plan_name, plan_type, premium, deductible, oop_max, source_url. Benefit amounts may be blank. Include one record per standard plan ID and matched cohort after reconciling source versions. Rates must be individual monthly nonnegative USD (premium > 0); deductible and OOP max must be comparable in-network individual medical amounts, otherwise leave blank. Exact duplicates are removed; conflicting duplicates reject the file. No automatic fuzzy issuer grouping. No service-area or CSR variant assumptions. Input must not contain member-level or sensitive data. Imported source URLs are unverified. Exported text is escaped against spreadsheet formula execution.

## Oscar-specific investigation
KFF's June 2026 analysis identifies Oscar Health as a new Alabama marketplace participant for plan year 2026. The dashboard links this observation to a sourced market-entry review queue and a state comparison, without claiming internal enrollment or 2027 coverage. [KFF analysis](https://www.kff.org/affordable-care-act/how-has-insurer-participation-in-the-aca-marketplaces-changed-in-2026/).

## Design direction
The visual system takes inspiration from the corporate Oscar Health identity (warm cream #F3EFE3, espresso #1F0D05) and Oscar Insurance's signature Hot Blue #4F50FF. Large lowercase geometric headings, generous whitespace, pill actions, restrained charts, lilac and warm-neutral surfaces. This is an original work sample, not an official UI or brand copy. System fonts approximate the visual feel rather than using proprietary typefaces or logos. Sources: [BUCK](https://www.buck.co/work/oscar-health-brand-identity), [Oscar Design](https://oscardesign.team/How-we-redesigned-the-Oscar-brand-to-speak-to-our-growing-member-base), [BrandKit](https://brandkit.superlabs.co/brands/oscarhealth.com).

## Validation performed during authoring
The committed JavaScript was parsed and executed in a test isolate using a lightweight DOM and URL test shim. 18 checks passed, including snapshot coverage, uniqueness, reconciliation, numeric scenario arithmetic, CSV duplicate handling, invalid inputs, literal DOM references, dashboard initialization, universe filtering and the fictional plan workflow. This is not a full browser rendering, accessibility audit, live deployment test or verification of raw CMS/SERFF files. The copied committed CSVs and final SQL were also executed using Python/SQLite: all eight QA queries returned zero failures, producing 51 market rows and 23,130,860 selections. Run Node and the Python/SQLite audit again in your own environment before use. No insurance, legal or financial advice.
