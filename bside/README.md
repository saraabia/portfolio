# B-SIDE — Artist Stories

[Open the public app](https://saraabia.com/bside/)

Independent portfolio project by Sara Abia. A worked editorial proposal for Olivia Dean, based on published Apple Music sources. No relationship with Apple or the artist is implied.

## Workspaces
- Artist story and prior coverage.
- Editorial cut: choose and reorder eight potential outputs, with suggested measurement and a listening journey.
- Capture map: shared decision dependencies across three proposed captures. A simulated music-rights hold affects three outputs; an appearance hold affects all eight. No actual approvals are asserted.
- Charts and listening: a small dated excerpt of public charts from six markets, optional live refresh of the selected storefront, visible-rank comparisons, and on-demand public catalog previews.
- Creative studio: original typographic artwork, editable copy, three formats/palettes, local image import and PNG export.
- Export an editable Markdown handoff from the selected cut.

## Performance
Static HTML, CSS and vanilla JavaScript. No framework, font requests, chart fetches, analytics, image loads or audio requests on initial render. Only a compact chart excerpt is included. Live chart refresh and audio are explicitly user-triggered and may be unavailable depending on Apple's service/browser policies. Everything essential works without remote chart data. Local workspace preferences persist in the browser. Uploaded images stay in the current session.

## Run
Serve this directory with any static web server or open index.html. The public version lives within the portfolio GitHub Pages repository. No build step or API key.

## Research and limitations
Source links are available inside the app. The six-storefront snapshot was captured December 23, 2026. Saved data includes the first five tracks in each market plus Olivia Dean at UK rank 40. A refresh attempts the full public top-50 feed for the selected market. Absence in the excerpt is not absence from a chart. Public ranks are not listener counts, growth or booking likelihood. Written features and metadata reviewed; full existing interviews have not been reviewed. Editorial choices are proposals, not Apple's internal practices. No booking, clearance, campaign results or placement is implied.

## Dependency checks
Initial state: 8 outputs need review. Simulated music rights hold: 3 held, 5 remain under review. Simulated appearance permission hold: all 8 held. Addressed simulated decisions never establish actual approval. The dependency calculations were checked before committing.
