# Shortlist

**Find the catch before you apply.**

An independent product concept by Sara Abia: a working prototype that exposes internship requirements and the evidence behind them before an applicant invests in an application.

**All eight employers, roles, source excerpts and checked dates shown in the demo are fictional.** This project is not affiliated with or endorsed by WayUp, OneEthos or any job platform. It is not a live job board and cannot submit applications.

## Why this exists

During a Spring 2027 internship search, several plausible results required a second check: an indexed description outlived the employer's application, a remote role had state restrictions, and degree requirements differed from the broad label “student.” A high skills match did not settle those questions.

Shortlist separates three outcomes:

| Decision | Meaning |
| --- | --- |
| Ready to review | Current example employer status and all selected requirements match. |
| Confirm first | At least one required fact is missing or the status evidence is stale, with no explicit conflict. |
| Outside your filters | At least one explicit requirement conflicts with the selected profile. The role remains visible and saveable. |

There is no opaque match score. A missing requirement becomes a question, not an automatic rejection. “Ready” does not assess qualifications, work authorization, legal eligibility, or the likelihood of an offer.

## Try it

Serve this directory with any static HTTP server. For example:

```bash
python -m http.server 3000
```

Then open `http://localhost:3000`. ES modules require HTTP serving; opening `index.html` directly through `file://` is not supported.

No install, build, API key, external font or third-party script is required.

### A one-minute walkthrough

1. The default graduate / California / Spring / 20-hour profile produces **2 Ready, 2 Confirm, 4 Outside**.
2. Open **Signal House**. The newer job-board badge says open; employer evidence says closed. The employer evidence governs the decision.
3. Open **Harbor Data**. “Remote” has no state rule. The result is **Confirm**, and the card names the exact question to resolve.
4. Select **Try a different profile**. Undergraduate / Michigan produces **4 Ready, 2 Confirm, 2 Outside**. The list explains why two roles change.
5. Save any role, inspect the Saved view, and export a CSV with its decision and unresolved questions.

No role is ever silently deleted. A saved role remains saved when a profile change alters its decision. Saved roles and profile controls last only for the current page session; reloading resets them.

## Functional scope

- Profile controls for education level, work state, term, maximum hours, remote work and wages.
- Six separately explained checks: open status, location, education, term, hours and pay.
- Employer-source precedence over job-board status, even if the board badge is newer.
- A seven-day **illustrative, unvalidated** freshness threshold for application status.
- Unknown evidence is distinct from an explicit conflict.
- Save, remove, view, sort and CSV export.
- Native keyboard-accessible dialogs, labeled controls, focus return, reduced-motion support and responsive layouts.
- No server requests, cookies, personal information collection, analytics or persistent browser storage.

The browser date does not change the demo outcomes: all checks are evaluated as of **December 22, 2026**, so the example remains reproducible.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Semantic interface, brief dialog and project content |
| `styles.css` | Responsive interface and accessible interaction states |
| `data.js` | Explicitly fictional roles and evidence |
| `rules.js` | Pure decision rules, source precedence, sorting and CSV export |
| `app.js` | Browser state, interaction, dialogs and rendering |
| `PRODUCT_BRIEF.md` | Problem framing, user stories, scope, metrics and tradeoffs |
| `tests/rules.test.mjs` | Boundary and conflict tests for the decision engine |

## Test

```bash
node tests/rules.test.mjs
```

The tests target meaningful risks: source conflict, stale status, unknown facts, education mismatch, pay-unit confusion, profile changes, sorting and spreadsheet formula injection in exported text.

## Publish with GitHub Pages

The five interface files (`index.html`, `styles.css`, `app.js`, `data.js`, `rules.js`) and the two Markdown documents can be served directly from a repository root or subdirectory. All application imports and styles use relative URLs. GitHub Pages needs no build step. Keep `README.md` and `PRODUCT_BRIEF.md` beside `index.html` so the documentation links work.

## Product integrity

This is an AI-assisted independent build, not the outcome of a commissioned engagement. The reasoning, proposed experiment and acceptance criteria are documented for review. No user interviews, deployment metrics, commercial results or employer endorsement are claimed. Any future production system would need reliable evidence ingestion, human correction, privacy design, accessibility testing, monitoring and real user validation.

See [the product brief](PRODUCT_BRIEF.md) for the research boundary and the proposed next experiment.
