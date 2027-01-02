# FIRST QUESTION — research and product hypothesis

**Problem:** Ingredient-level parsing does not by itself settle an incomplete source document, an unlogged supplier change, or shared-equipment risk. Those are *service-handoff* problems. The prototype highlights the difference between knowing an allergen is declared and having evidence to answer a particular guest's question.

**Independent design hypothesis:** A menu should present 'Cannot confirm yet' when evidence is incomplete, route the matter to staff, and invalidate any old staff note after the recipe/supplier version changes. This could reduce the risk of falsely reassuring language. It has **not** been evaluated with real venues or measured for outcomes.

**Sources**

- Foodini homepage: https://foodini.co/ — product descriptions include ingredient-level enrichment, personalized dietary menus, and dietitian-led QA.
- Foodini mission: https://foodini.co/mission — source-of-truth ingredient data and multi-channel distribution are product promises.
- FDA food allergy guidance: https://www.fda.gov/food/buy-store-serve-safe-food/food-allergies-what-you-need-know — nine major US allergens, packaged-food labeling context and risks.
- FDA sesame update: https://www.fda.gov/food/food-allergies/faster-act-sesame-ninth-major-food-allergen — sesame became a major U.S. allergen from 2023.

**Experiment worth actually running with authorization:** In an actual restaurant, randomly rotate staff training on 'ask, trace, escalate, update' at the shift level while keeping safety protocols unchanged. Track *time to escalate an unresolved question*, *proportion of answers with a current cited recipe source*, *stale supplier notes identified*, and staff perception of whether the workflow saves effort. Require food-safety lead approval and do not use diners with allergies as test subjects for unsafe behavior. Measure aggregate operational data only, never record individual medical/dietary details without explicit authorization.

**Out of scope:** Any real classification of menu safety, allergy diagnosis or treatment, legal compliance, dietitian assessment, and live data integration. Nothing should be described as a shipping Foodini feature.
