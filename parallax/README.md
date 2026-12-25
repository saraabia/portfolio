# Parallax

[Open it](https://saraabia.com/parallax/) by [Sara Abia](https://saraabia.com/)

![The names of 26 languages in red, and a circle where only English is left](preview.png)

On the App Store, Lost in Play lists 27 languages. On Apple Arcade, its page lists one. Parallax compares both pages for the games that have two.

## What I found (December 25, 2026, US App Store)

- 284 Arcade games. 150 have a + in their name, which means a version of the game was already on the App Store.
- I matched 110 of those to the same studio's App Store version. 86 pairs list the same languages, 9 Arcade pages list more, 12 list fewer and 3 are mixed.
- The 12 with fewer are missing 182 languages between them. They're in [twelve-games.csv](twelve-games.csv), with links to both pages.
- 133 of the 284 list Arabic: 26 of the 150 with a +, and 107 of the other 134.

A store page shows what the app declares. It doesn't prove what's inside the game, and I haven't tested these on a phone yet.

## Files

- `data.js`: the catalog, the 12 pairs and the countries
- `words.js`: language names drawn as shapes
- `app.js`: the wall, the circle and the country picker
- `test.cjs`: checks every number on the page
- `scout/`: the 100-game map. Dorfromantik, The Case of the Golden Idol and Slay the Spire 2 start out set aside, and each one says why

Run the tests with `node test.cjs && node scout/test.cjs`. Nothing to install.

## Sources

Apple's public lookup service for game pages. [Apple's newsroom](https://www.apple.com/ma/newsroom/2026/09/icloud-plus-expands-to-include-apple-tv-and-apple-arcade/) and [MacRumors](https://www.macrumors.com/2026/09/15/icloud-plus-includes-apple-tv-arcade-100-countries/) for the iCloud+ countries. [Unicode CLDR](https://cldr.unicode.org/) for the languages people use in each country. Steam for reviews and tags.

Typefaces, all under the SIL Open Font License: Readex Pro, Dela Gothic One, Lalezar, Rubik, Kanit, Black Han Sans, Baloo 2 and its sister families, and Noto Sans.

An independent project. Not affiliated with Apple or any studio named here. Game names belong to their owners.
