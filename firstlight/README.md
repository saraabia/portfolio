# Firstlight / Field Lab

**Independent Commercial Sales Development work sample — Sara Abia, 28 December 2026**

**Live:** https://saraabia.com/firstlight/  
**Portfolio:** https://saraabia.com/  
**Separate earlier Firstlight project:** https://saraabia-firstlight.vercel.app/

## The question

Can I turn a public company-growth announcement into a relevant finance conversation **without pretending I know the prospect's pain**?

I built this as practice for Ramp's Commercial Sales Development Representative position. The goal is to show the judgment behind prospecting, not to pass off a list of fast-growing companies as qualified pipeline.

## What is inside

1. **Signal queue:** Infisical, Footprint, and Augment, each with a dated original announcement. Adjustable, subjective 1–5 account-scoring factors; the resulting score out of 100 is **not** a probability of a meeting or a close.
2. **Account briefs:** Sourced facts, separate hypotheses, what remains unknown, buyer *role* hypotheses, discovery questions, and reasons to disqualify.
3. **Outreach studio:** Editable cold email, short call opener, LinkedIn message, and objection-handling examples. A five-part mechanical writing checklist, not fake AI scoring.
4. **Coachability lab:** Deliberately weak initial pitch, editable revision, optional local 45-second practice recording, and an explicit feedback/iteration log. The log starts empty; no outside coaching is fabricated.
5. **Manager readout:** A focused explanation of the decisions, with a downloadable Markdown brief.

Browser changes persist locally via localStorage. The application uses plain HTML/CSS/JavaScript and does not require an account, back end, API key, tracking script, or paid service. The optional audio recording requires microphone permission and HTTPS; recordings stay in the browser and are not uploaded.

## What it does *not* claim

- It does not integrate with Ramp, Salesforce, or any live CRM.
- It does not establish whether any featured account is an existing Ramp customer.
- It does not verify named finance decision-makers or internal finance-tooling needs.
- It has not contacted prospects or measured responses, pipeline, or conversions.
- Hiring/funding signals alone do **not** prove commercial fit. All claims must be rechecked before anyone sends real outreach.

## What I'd ask an SDR manager

**Which account would you disqualify first?** What would you change about the first discovery question? The purpose of the feedback log is to show the next revision, not merely state that I'm coachable.

## Why this approach

Ramp's Commercial SDR description emphasizes business curiosity, sound commercial judgment, practical AI fluency, and coachability. In his December 2026 conversation with David Senra, Karim Atiyeh explained how Ramp reduced sales-administration overhead to give sellers more time with customers. The organizing principle here is similar: use technology to support better human conversations, not create more noise.

## Sources (research snapshot: December 28, 2026)

- [Infisical — October 27, 2026 funding and hiring announcement](https://infisical.com/blog/series-b)
- [Footprint — September 16, 2026 Series B and expansion](https://www.prnewswire.com/news-releases/footprint-raises-25-million-series-b-to-scale-percy-the-ai-operating-system-for-risk--compliance-302880661.html)
- [Augment — December 1, 2026 Series B](https://www.goaugment.com/blog/augment-100m-series-b)
- [Ramp — Commercial SDR role](https://jobs.ashbyhq.com/ramp/60d6aef5-b60d-4163-82b7-00bad89c6d3f)
- [Ramp — Karim Atiyeh interviewed by David Senra](https://ramp.com/blog/karim-atiyeh-david-senra-interview)

## Running and testing

Open index.html in a browser or serve the repository directory locally with python3 -m http.server. Microphone recording needs HTTPS or localhost. For DOM smoke tests, run from the repository root:

~~~bash
npm install --no-save --no-package-lock jsdom@26
node firstlight/smoke.test.cjs
~~~

The GitHub Actions workflow runs these tests on changes to the project and portfolio. Tests cover navigation, signal ranking, filters, account details, draft editing, reset, feedback logging, and core JavaScript runtime. Automated tests do not exercise live microphone hardware or the public site's HTTP availability.

**Independent work sample, not affiliated with or endorsed by Ramp.**
