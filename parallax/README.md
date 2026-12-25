# Parallax

[Open the interactive project](https://saraabia.com/parallax/) · [Read the acquisition brief](https://saraabia.com/parallax/#brief) · [Sara Abia](https://saraabia.com/)

![Parallax game similarity map](preview.png)

Which three games would you investigate for Apple Arcade? Parallax compares 70 scouting candidates with 30 historical Arcade references. I would call Toukana Interactive about Dorfromantik first. Swapping it for Tiny Bookshop moves the baseline portfolio score by just 0.05 points. A touch prototype and the deal terms would matter more to me than that margin.

## Try it

1. Select a title in **Atlas**. Open its dossier to inspect the player tags, the closest comparisons and the source listings.
2. In **Slate lab**, pin a game or change the production constraint. **Test rights & timing** removes two candidates with unresolved release questions.
3. Run **32 scenarios** to see which games survive changes to the weights. Generate a decision memo with substitutes.
4. In **Pitch screen**, try a sample description or paste your own. The text stays in the browser. Matching is based on literal tag phrases.

## Implementation

- [games.js](games.js) stores a December 2026 snapshot of public Steam listings with links to Apple sources for reference titles. Each Steam ID maps to `https://store.steampowered.com/app/{id}/`. Row order matters to the editorial annotations.
- [model.js](model.js) calculates rank-weighted tag cosine similarities and an approximate Wilson lower bound from rounded reviews. It enumerates the 54,740 possible three-title slates before constraints and penalizes redundant games using mean pairwise similarity.
- [app.js](app.js) renders the interactive network, dossiers, pitch comparison and decision memo. The landscape artwork is procedural.
- [test.cjs](test.cjs) checks the dataset, similarity symmetry, reference matches, constraints and robustness analysis.

Open `index.html` in a modern browser. For local HTTP preview run `python3 -m http.server 8000` in this directory and visit http://localhost:8000. Run `node test.cjs` for the model tests. No package installation or API credentials are required.

## Limits

This is my independent portfolio project. Apple has no involvement. The sample is curated. Some references are related editions and some may no longer be available. Review scope varies by listing. Effort estimates, categories and priorities are judgments. Scores prioritize further research and cannot verify rights, predict subscriber retention or estimate deal value.
