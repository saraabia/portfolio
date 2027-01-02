# FIRST QUESTION — an independent dietary confidence field lab

**Live:** https://saraabia.com/foodini-field/

An original, operational service-handoff exercise inspired by the public Foodini dietary-intelligence platform. Not commissioned by, affiliated with, or built on Foodini's internal technology. All restaurants, staff notes, menus, allergens-in-recipes and approval states in this example are **fictional**.

## The business question

When a diner asks a specific dietary question, information can be incomplete even when the menu looks polished. How can a venue expose that uncertainty, route it to an appropriate human, retain what was checked and invalidate stale confirmations after a supplier change?

This is not an allergen detection engine or a menu safety certification. It is an intentionally narrow, testable **service escalation and communication layer**.

## Functional demo

1. Select one of **five wholly fictional dishes** and one of the **nine FDA-recognized major allergens**.
2. Inspect declared ingredients and supplier/cross-contact gaps. A known allergen is always flagged **Contains**; everything not fully checked remains **Cannot confirm yet**.
3. On a dish without a known ingredient match, perform a **fictional** recipe and cross-contact review, write a note and record an allergen-specific, revision-scoped note. The wording deliberately avoids certifying food as safe.
4. Trigger a supplier revision and watch the old review **become stale** automatically.
5. Inspect mock channel distribution cards (QR, kiosk, online ordering, staff brief) and export a session audit JSON or CSV.
6. Review four **original marketing/staff assets**, including a food-service message, operator LinkedIn post, staff cue and 20-second short storyboard. Copy or download each.

## Source material

- Foodini, dietary intelligence platform and dietitian QA: https://foodini.co/
- Foodini, company mission, multi-channel distribution and human review: https://foodini.co/mission
- FDA, nine major U.S. food allergens: https://www.fda.gov/food/buy-store-serve-safe-food/food-allergies-what-you-need-know
- FDA, sesame added as the ninth major allergen: https://www.fda.gov/food/food-allergies/faster-act-sesame-ninth-major-food-allergen

## Integrity and safety

The FDA's packaged-food allergen-labeling requirements do **not** imply that a real restaurant item is safe. Menu recipe declarations do not rule out cross-contact, suppliers change, and other allergens can exist beyond the nine major categories. **Never rely on this fictional demo to make a food allergy or medical decision.** A diner must contact the actual venue about ingredients and cross-contact and follow their healthcare team's guidance. A completed fictional check is not an allergy-safety certification.

Browser data remains in the current JavaScript session and is not uploaded. Every publication surface in the prototype is a visual mock; nothing is actually pushed to a menu or QR provider.

## Reproduce

Open `index.html` in a modern browser, or recreate the standalone build from source:

```bash
python build.py
node tests/test_engine.js
python tests/browser_check.py  # optional, requires Playwright and Chromium
```

The engine's 11 tests cover known allergen blocking, unresolved evidence, separate recipe/cross-contact review, recipe-version invalidation and CSV export. A Playwright smoke test exercises the full selection → staff review → supplier change → invalidation journey with no console errors.
