# Parallax

[Open the interactive project](https://saraabia.com/parallax/) · [Read the acquisition brief](https://saraabia.com/parallax/#brief) · [Sara Abia](https://saraabia.com/)

![Parallax game similarity map](preview.png)

Which three games would you look into for Apple Arcade? Parallax compares 70 candidates with 30 games that have been on Arcade. My pick is Chants of Sennaar, with Tiny Bookshop close behind. It came first once I set aside six games: Dorfromantik (a phone version is already announced), The Case of the Golden Idol (just left Netflix), Slay the Spire 2 (Early Access), and Shogun Showdown, Into the Breach and Spiritfarer (on iPhone only through Crunchyroll or Netflix). It stayed in the top three in all 16 versions of the scoring and in all 58 touch-guess tests.

## Acquisition desk

[Open the decision desk](https://saraabia.com/parallax/diligence.html). This adds an evidence-first candidate screen, 64 joint weight/effort stress scenarios (including recorded iPhone ports), a complete evidence register, illustrative unit economics and exportable acquisition memo. It distinguishes a scouting recommendation from rights, production and financial approval. No gameplay, proprietary data, contract terms or outreach are claimed.

## Try it

1. Pick a game in **Atlas** to see its tags, its closest games, its iPhone rating where it has one, and its sources.
2. In **Pick three**, mark games as must-haves, set them aside or change how much touch work you'll accept.
3. **Try 16 versions** turns each of the four sliders up and down by a third, in every combination. **Test my guesses** moves each touch rating I guessed one step easier and one step harder, one game at a time.
4. In **Describe a game**, try a sample or paste your own. The text stays in your browser. Matching uses tag phrases.
5. **Read the brief** for the case for Chants of Sennaar, why Apple might say no, and what I don't know yet.

## How it's built

- [games.js](games.js) holds Steam reviews and tags from December 22, 2026, links to Apple sources for the 30 Arcade games, and an iPhone check from December 25, 2026 (seller, stars, ratings) for 22 candidates.
- [model.js](model.js) works out tag similarity and a review score marked down for small samples, tries all 54,740 groups of three, and runs both tests.
- [app.js](app.js) draws the map, the game pages, Pick three and Describe a game. The landscapes are drawn by code.
- [test.cjs](test.cjs) checks the data, the similarity math, the set-aside games and both tests.

Open `index.html` in a browser, or run `python3 -m http.server 8000` here and visit http://localhost:8000. Run `node test.cjs` for the tests. No packages or keys needed.

## Limits

This is my own project. Apple has no involvement. The list of games is my choice. For games not on iPhone, touch effort is my estimate, and so are the groups and weights. Scores help decide what to look into next. They can't confirm who holds the rights, predict whether players stay subscribed or put a value on a deal.
