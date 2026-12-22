# Shortlist: make the first pass trustworthy

**Sara Abia · Independent product concept · December 2026**

## Decision in one paragraph

Before building another recommendation score, test whether showing the evidence behind basic application requirements helps students identify worthwhile applications faster. Keep the intervention narrow: an evidence card for status, location, degree level, term, hours and compensation. Show missing facts as questions. An explicit mismatch should explain itself and remain accessible; it should not silently remove an opportunity.

## Observed problem, and what remains unproven

This concept arose from one person's Spring 2027 internship research, recorded in a working tracker. The research encountered indexed descriptions after an application had expired, remote listings with state restrictions, uncertainty about whether graduate students qualify, and compensation described in daily expense allowances rather than hourly wages.

That is enough to justify a small prototype, not enough to estimate prevalence or claim a market-wide problem. No student interviews, employer interviews, usability sessions or conversion experiments have been conducted for this concept. The demo's eight roles are **fictional scenarios**, not a list of current openings.

### Public role references that shaped the scope

- [WayUp: Product Management Intern](https://www.wayup.com/i-Start-Ups-j-Product-Management-Intern-Remote-WayUp-413827003224437/), reviewed December 22, 2026. The posting specifies a Spring 2027 term, 15 weekly hours and undergraduate/graduate/recent-graduate eligibility. Its product work emphasizes research, scoping, analytics and prototypes. This makes the individual requirement fields concrete; the page's existence does not validate this product hypothesis.
- [OneEthos: Product Management Intern](https://job-boards.greenhouse.io/oneethos/jobs/4459298009), reviewed December 22, 2026. The posting specifies U.S. remote work and a 20-hour weekday schedule. It illustrates why the label “remote internship” alone is insufficient to evaluate a schedule.

No statement in this case study implies either employer has this problem internally, requested the prototype, or endorses it. A current job page can change after the review date.

## User and job to be done

**Initial user:** a student seeking a part-time internship during a specific academic term, with a small number of non-negotiable location and schedule constraints.

**Job:** “When a role looks promising, help me distinguish a known fit, an actual conflict and a missing fact before I spend time tailoring my application.”

**Business hypothesis:** a platform may earn repeat use by helping candidates avoid wasted application effort, even if that produces fewer immediate outbound clicks. This must be tested against both applicant outcomes and employer outcomes.

**Non-goal:** predicting who will be hired. The prototype does not infer nationality, age, disability, visa status, work authorization or employer sponsorship. It also does not determine legal eligibility from a degree title.

## Proposed experience

1. The applicant selects a small set of explicit constraints.
2. Each role receives six independent checks with an evidence record.
3. The interface presents three outcomes: **Ready to review**, **Confirm first**, **Outside your filters**.
4. An evidence card shows the relevant source text, source type, check date, reason and next question.
5. The applicant saves any role and can export a shortlist with unresolved questions.

The working demo uses deterministic rules so changes are explainable. AI could later propose structured facts from source pages, but it should not silently turn “not mentioned” into “not eligible.” A source record and a review process would still be required.

## Important product decisions

### 1. Separate missing information from rejection

If a page says only “remote,” California eligibility is unknown. The result is **Confirm first**. If it explicitly restricts work to Michigan, a California profile receives a location conflict. This distinction is more useful than assigning both roles a lower fit percentage.

**Tradeoff:** more visible uncertainty can feel less decisive. The next question needs to be specific enough to resolve.

### 2. Prefer authoritative status evidence

When an employer application says closed and a newer board card says open, use the employer status. The data model retains both records so the conflict can be inspected.

**Tradeoff:** employer pages can also be wrong or slow to update. A correction path is essential in production. The prototype never claims certainty beyond its example evidence.

### 3. Make freshness explicit

The demo evaluates status evidence against a fixed December 22, 2026 reference date and a seven-day threshold. After that threshold, old “open” or “closed” evidence becomes a question rather than a current assertion.

**Tradeoff:** seven days is a design assumption, not a validated optimum. A production threshold might depend on employer integration quality, deadline, role age and observed status-change frequency. It should be calibrated against known outcomes, not picked to make dashboards look green.

### 4. Preserve agency

Every role remains visible in the all-results view. Applicants may save roles that do not match their current filters. A graduate student should be able to inspect an undergrad-only requirement rather than have a model quietly decide for them.

**Tradeoff:** the interface is slightly longer than a binary eligible/ineligible list. The explanation is the value proposition.

### 5. Preserve compensation units

The demo distinguishes wages from expense reimbursements. A daily travel allowance is not transformed into an hourly wage. Choosing “wages or salary required” makes an expenses-only role a visible conflict.

**Tradeoff:** real compensation can be more complex. A future schema would need hourly, salary, fixed stipend, reimbursements, contingent pay and credit-only arrangements. This prototype implements only the examples it can explain correctly.

## Acceptance criteria

| User story | Acceptance criterion |
| --- | --- |
| As an applicant, I want to understand a decision. | Every outcome has a reason and an evidence card; there is no unexplained numerical score. |
| I want an unclear requirement to remain an opportunity. | A missing mandatory fact produces Confirm, unless another explicit conflict already makes the role Outside. The unknown remains visible in either case. |
| I want current employer evidence to outweigh a board badge. | A recent closed employer status overrides a more recent open board status. |
| I want an outdated check to be acknowledged. | Employer status older than seven days produces a recheck question; future/invalid dates never count as current. |
| I want to change my constraints without losing my shortlist. | Changing the profile reevaluates all roles and retains saves. |
| I want to take the next step elsewhere. | CSV export includes the demo label, reference date, profile, decision, evidence date and unresolved questions. |
| I want to use the interface without a mouse. | Controls have programmatic names; native dialogs support keyboard navigation and Escape; focus returns to the initiating action when it remains present. |

## Measurement plan — proposed, not achieved

### Primary measure: qualified application starts

Of application starts, what share had current employer evidence and no unresolved mandatory eligibility requirements at the time of the start?

For an experiment, define the mandatory gates and audit rules before launch. Do not let a UI-generated “Ready” label validate itself. Independently review a sample against current employer-confirmed facts.

### Supporting measures

| Measure | Why it matters |
| --- | --- |
| Median time to identify three suitable roles | Tests whether the feature reduces effort rather than adds bureaucracy. |
| Avoidable requirement conflicts discovered after starting an application | Tests whether users encounter fewer preventable dead ends. |
| Unresolved-gate resolution rate | Shows whether questions lead to decisions or merely accumulate. |
| Stale-status escape rate | Measures how often an applicant reaches a closed employer application after seeing current/open status. |
| Return use and shortlist-to-application completion | Distinguishes a useful workflow from an interesting one-time interaction. |

### Guardrails

- **False exclusion:** the proportion of “Outside” decisions contradicted by employer-confirmed eligibility. Inspect by rule type; do not claim zero risk from the current test suite.
- **Opportunity visibility:** ensure uncertain roles remain discoverable and saveable.
- **Employer quality:** monitor completed eligible applications and recruiter feedback, not only click volume.
- **Update cost:** track manual review volume, evidence refresh latency and page changes that break extraction.
- **Accessibility and privacy:** test keyboard/screen-reader use and avoid collecting unnecessary sensitive information.

No quantitative improvement or business impact is claimed by this prototype.

## Validation sequence

**Discovery:** interview approximately six students and two career advisers about recent abandoned applications. Ask for concrete examples before introducing the solution. This is a proposed first sample, not a completed study or a statistically representative one.

**Concept test:** give participants a balanced set of fictitious listings, including known matches, explicit conflicts and unknowns. Compare a standard listing card with the evidence-card experience. Counterbalance order to reduce learning effects. Measure task completion, false exclusions, time and confidence separately.

**Limited pilot:** if the concept helps, connect a small opt-in employer set with reliable requirement data. Audit every decision at first. Only consider broader automation once false exclusions, freshness and correction costs are understood.

## MVP scope and sequence

1. **First release:** explicit employer fields, evidence card, date checks, applicant filters, visible corrections. Focus on a small reliable inventory.
2. **After validation:** employer confirmation requests, applicant reports, saved-role change notifications and monitored ingestion.
3. **Defer:** personalized ranking, automated applications, visa eligibility, resume scoring and unrestricted web scraping. These would expand risk and complexity before proving the core value.

## Technical choices

The prototype is dependency-free static HTML/CSS/JavaScript. A pure rule module separates decisions from UI rendering. Source authority is evaluated before recency; status freshness is a separate check. Data and browser state stay local, with no cookies, analytics or stored user data. CSV fields are quoted and formula-like values are escaped.

The test suite covers the default graduate profile, a contrasting undergraduate profile, conflict precedence, stale status, missing requirements, future evidence dates, education mismatch, compensation units, sorting and export safety. Tests establish the specified rules work for these cases; they do not validate the product hypothesis or a production extraction pipeline.

## What this demonstrates

A concrete path from an observed workflow problem to a scoped product hypothesis, understandable decision rules, a working interface, acceptance criteria and an evaluation plan. The strongest next step is to test the assumption—not add a dozen more features.
