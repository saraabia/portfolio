# RELAY — the decision ledger

**Independent Formation Bio Business Development Operations work sample.** Not commissioned by, associated with, or integrated with Formation Bio. Created January 2, 2027.

![Actual app screenshot](outputs/desktop.jpg)

RELAY tests a very specific operating hypothesis: as an asset-acquisition organization grows, it needs to keep *deal context* attached to each source, approval and handoff. Executing tasks faster without retaining reasons can make the next decision slower.

This is inspired by Formation Bio's public plan to acquire **10–15 drug programs over 3–5 years** using its **$600 million Drug Development Accelerator Fund** (Oct. 28, 2026). CTO Dan Neil's Feb. 5, 2026 essay describes an AI-native enterprise in which meeting notes, diligence decisions and context become reusable infrastructure. RELAY addresses the *operational handoff* layer, not scientific conclusions or deal valuation. Formation Bio already has its own proprietary systems; this work is deliberately complementary rather than a claim that they lack them.

## What is genuinely built

1. **Evidence atlas:** four publicly disclosed asset deals (July 2025–December 2026), with original press-release links, rights geography, counterparties, subsidiary NewCos and an explicit unknowns register.
2. **Entity resolution map:** Formation Bio → licensors → assets → subsidiaries, with a crosswalk from LNK01006 to BLKR201 and later first-participant milestone.
3. **Real-versus-synthetic separation:** public transaction data NEVER populates workflow stage, owner, internal review or probability estimates. The six operating cases are purely fictional.
4. **Stage gate engine:** deterministic transitions require owner, evidence, rights review, scientific decision record, legal review and signing approval according to the stage. Rejects stage skips and failed gates.
5. **Operational recordkeeping:** synthetic handoff memo, CSV export, session decision log, board-ready public summary and source register. State is stored locally in the viewer's browser.
6. **Reproducibility:** standard-library Python validation, SQLite public/sandbox partitioned tables, CSV exports, and 21 successful unit tests. An additional browser test exercises the key UI flows in headless Chromium.

## Important data interpretation

- MIV-711: $30m announced upfront; up to $367.5m additional milestone payments; announced potential total $397.5m excluding royalties.
- FHND5032: disclosed *up to* $500m total upfront + milestones, with the standalone upfront payment amount **not publicly disclosed**.
- LNK01006/BLKR201: disclosed *up to* $605m combined upfront + milestones, with standalone upfront payment amount **not publicly disclosed**.
- Anti-CD226 mAb: upfront, milestones, royalties and equity were reported; numerical consideration amounts were **not publicly disclosed**.

These ceilings are NOT current spending, realized revenue, portfolio value, or risk-adjusted NPV. They must never be treated as additive committed cash. No clinical trial outcome is inferred, and an announced intent is not treated as a completed milestone.

## Run

The standalone application requires **no installation, keys, external scripts or network connections**: open `RELAY_Interactive.html` in a browser. JavaScript must be enabled.

To reproduce the data checks and exports:

```bash
python src/engine.py
python -m unittest discover -s tests -v
```

Browser smoke test (optional; requires Playwright and a locally installed Chromium):

```bash
python tests/test_browser.py
```

## Primary public sources

- Formation Bio, *MIV-711 exclusive worldwide licensing*, December 22, 2026: https://www.formation.bio/press/formation-bio-in-licenses-exclusive-worldwide-rights-to-medivir-miv-711
- Formation Bio, *FHND5032 miR-124 transaction*, January 29, 2026: https://www.formation.bio/press/formation-bio-licenses-mir-124-activator-for-autoimmune-diseases-from-ctfh
- Formation Bio, *LNK01006 TYK2 transaction*, December 10, 2025: https://www.formation.bio/press/formation-bio-licenses-phase-1-ready-cns-penetrant-tyk2-inhibitor-from-lynk-pharmaceuticals
- Formation Bio, *BLKR201 first participant dosed*, June 9, 2026: https://www.formation.bio/press/formation-bio-doses-first-participant-in-phase-1-trial-of-blkr201-a-cns-penetrant-tyk2-inhibitor
- Formation Bio, *IMIDomics anti-CD226 transaction*, July 29, 2025: https://www.formation.bio/press/formation-bio-licenses-first-in-class-anti-cd226-autoimmune-program-from-imidomics
- Formation Bio, *Drug Development Accelerator Fund*, October 28, 2026: https://www.formation.bio/press/formation-bio-announces-usd600-million-debut-fund-to-expand-drug-development-capacity
- Dan Neil, *Building an AI-Native Pharma Company*, February 5, 2026: https://www.formation.bio/blog/building-an-ai-native-pharma-company
- Divya Ramamoorthy, *Phyla*, October 19, 2026: https://www.formation.bio/blog/phyla

The full source register is in `data/sources.json`.

## Boundaries

This is a technical and operating work sample, not medical advice, scientific diligence, an acquisition recommendation, or an operational view of Formation Bio's private deals. All synthetic workflow records are clearly identified. Browser audit checksums are lightweight UI summaries; the Python `chain_events` / `verify_events` implementation uses SHA-256 for an independently reproducible tamper-detection example. No application security claims are made for either implementation.

## Structure

```
RELAY_Interactive.html         Standalone executable UI
src/app_template.html         UI source
src/build_app.py              Deterministic HTML bundler
src/engine.py                 Evidence quality checks, gate engine, SQLite, exports
src/__init__.py
 data/public_deals.json       Transcribed, source-linked real public facts
 data/operating_cases.json    Entirely fictional CRM cases
 data/sources.json            Sources with links and publication dates
 tests/test_engine.py         21 deterministic unit tests
 tests/test_browser.py        Functional UI smoke test (Playwright)
 outputs/                     Generated reports and previews
```
