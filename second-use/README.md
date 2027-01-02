# SECOND USE — A behavioral newsroom for GenAIx

**Independent, unsolicited content and growth work sample (January 2027).** Not commissioned by GenAIx, not a deployed marketing system and not affiliated with its research lab. Nothing has been published to external channels.

**Demo:** https://saraabia.com/second-use/

## The editorial thesis

Companies can count activated seats and training completion, but those are not the same as repeated behavior in a real workflow. GenAIx says, on its public homepage, “A license is not adoption. A lesson is not a new habit.” This project turns that thesis into a content operating system anchored in responsible interpretation of real research.

## What works

- A canvas-based **illustrative behavioral funnel** with interactive manager support, workflow fit and practice-time controls. The 240 simulated workers and the probabilities are *invented visual examples*; they are **not empirical forecasts**. An explicit label says so in the app.
- Six research-backed **editorial pillars**, each with independently written LinkedIn copy, X copy, five-slide carousel text, a 25-second short storyboard, an experiment prompt, an interpretation boundary and original-source link.
- A working **content editor** with channel switching, live word/character count, claim/provenance warnings, copy/export and a 1200×630 source-card PNG generator.
- A **12-asset calendar** across January 4–29, 2027, with editable review states, browser-local persistence and CSV/JSON exports. It does not schedule or publish posts.
- A **source-required event recap composer** that produces a reviewable draft only when user notes and a reference URL are supplied. It never fabricates what an event speaker said.
- A rendered **five-page LinkedIn PDF carousel**, a 25-second **original 9:16 video** (text-based, silent; no licensed assets) and a complete copy deck.
- Tested JavaScript business logic, including the simulator's deterministic behavior, numerical-claim checks, export structure and event-source guardrails (15 passing tests).

## Research provenance

All facts are transcribed with context and caveats in `data/sources.json` and `data/stories.json`.

- **GenAIx:** https://genaix.org/ — company messaging, not empirical evidence.
- **Gallup, 2026:** https://www.gallup.com/workplace/704252/workplace-separates-adopters-holdouts.aspx — observational findings from 23,717 US employees; reported 88% vs 55% among those whose employers made AI available, by perceived workflow fit. **Association, not causality.**
- **NBER (revised 2025):** https://www.nber.org/papers/w33795 — field experiment in 66 firms / 7,137 workers; treated participants who used the tool reduced email time by about two hours per week in the latter half, but no detectable shift in overall task composition.
- **NBER (2023):** https://www.nber.org/papers/w31161 — one customer-service study, 5,179 workers, about 14% average gain in issues resolved per hour; about 34% for novice/lower-skilled agents.
- **Gallup (Sept. 9, 2026):** https://www.gallup.com/workplace/713231/ai-not-reassure-workersmanagers-do.aspx — observed anxiety patterns, not causal evidence.
- **Constructor University (Dec. 18, 2026):** https://constructor.university/news/25-years-constructors-noah-habtemichael-change-maker — founder interview, not private knowledge.
- **Noah Habtemichael YouTube (Aug. 21, 2026):** https://www.youtube.com/watch?v=qqfaXwZH8o0 — only the published video description informs the *sample* event notes; no invented quotes or outcomes.

## Run and reproduce

Open `index.html` in any current browser. All program logic and research data are inlined by `python build.py` so the page runs offline without credentials or third-party scripts.

```bash
python build.py
node tests/test_engine.js
python tests/browser_check.py  # optional, requires Playwright and Chromium
python make_assets.py        # optional, requires ReportLab, Pillow, ffmpeg
python make_resume.py        # optional, requires ReportLab
```

## Deliverable structure

```
index.html                    Standalone interactive application
src/template.html            Editable UI
src/app.js                   Browser interactions and exporters
src/engine.js                Tested data and editorial guardrails
build.py                     Deterministic static bundler
data/stories.json            Six original channel-specific editorial stories
 data/sources.json           Evidence ledger and interpretation boundaries
outputs/content_calendar.csv Proposed publishing cadence
outputs/ready_for_review.md  Complete channel draft library
outputs/second_use_carousel.pdf  Five actual carousel slides
outputs/second_use_vertical_short.mp4  Original 25-second vertical short
outputs/hero.png             Verified local browser screenshot
```

## What it is not

This work does not assert GenAIx owns the sample research, has endorsed the copy, has approved any post, or has produced any fictitious workplace outcomes. No external scheduling/posting, CRM, AI API or analytics accounts were accessed. The simulated funnel is an explanatory illustration, not a study.
