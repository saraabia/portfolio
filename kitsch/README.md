# Kitsch Creative Review

An independent application work sample by Sara Abia. Not affiliated with or commissioned by Kitsch.

## The product decision

Kitsch's Social Media Intern description combines weekly post-performance recaps with creator briefs. This prototype connects those two tasks: review a comparable signal, inspect its limits, then draft a question for a creator to test. It does not claim to replace the team's existing reporting or attribution.

## Completed features

- Eight explicitly fictional demo posts across TikTok and Instagram.
- CSV paste/import with required headers, quoted-field handling, missing-versus-zero values and numeric validation.
- Saves, shares or comments per 1,000 views; ranking restricted to one platform and one chosen metric.
- Configurable minimum views, with missing counts and zero/missing views excluded from ranking.
- Editable creator brief: hook, shots, hypothesis, call to action, workflow stage and evaluation plan.
- Plain-text brief and CSV review downloads; no backend, analytics or persistent storage.
- Semantic controls, keyboard focus styles, responsive layout and reduced-motion support.

## Evidence and scope

All demo performance data and post titles are invented. The initial creative concepts are original proposals informed by Kitsch's product instructions, not audience research or existing campaign results. No firsthand filming or video-editing experience is represented.

The default 5,000-view screening rule is adjustable and is **not** a confidence threshold. Per-view rates describe actions, not unique users. Compare compatible observation windows, formats and distribution conditions; neither rankings nor engagement establish sales or causal lift. User-imported data is not independently verified.

Official sources reviewed December 22, 2026:

1. [Kitsch Social Media Intern](https://kitsch.applytojob.com/apply/PtGOA4I8Bw/Social-Media-Intern): weekly recaps and creator briefs.
2. [Kitsch Satin Heatless Curling Set](https://www.mykitsch.com/products/satin-heatless-curling-set-charcoal): wrapping/removal instructions and set contents. No efficacy claims are adopted.
3. [Northbeam's Kitsch customer story](https://www.northbeam.io/customer-stories/kitsch-acquired-more-new-customers-for-less-with-northbeam-apex): motivation to make measurement goals explicit. Vendor-reported results are not reproduced or validated by this concept.

## Run and publish

Serve this directory with any static HTTP server. No build step or API keys. Publish `index.html`, `styles.css`, `app.mjs`, `engine.mjs` and `demo.csv` together (for example at `/kitsch/`). Google Fonts is optional; local fallbacks are declared.

Run calculation/import/export checks with:

```sh
node test-engine.mjs
```

Twelve targeted tests cover the calculations, missing data, minimum-view boundary, platform separation, alternate objectives, CSV validation and spreadsheet-safe export. UI interaction and visual verification should be performed by the publishing agent before sharing the final public link.

No private contact details, application answers or work-authorization data are included.
