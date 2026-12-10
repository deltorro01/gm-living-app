# Scoring proposal: stop steering families towards the centre

**Status:** all three changes approved on 10 December 2026 and built. The rules are now in `SCORING.md`. One addition: the "Strong fit for …" / "Weaker fit" explanation cut-offs moved from 85 / 65 to 80 / 60 to go with change 1. This document is kept as the record of the reasoning and the measured figures.

## The problem

The family and downsizer lists favour inner areas in every city (noted in `DECISIONS.md` for Leeds, Sheffield and Newcastle). For example, Levenshulme tops the Greater Manchester family list, and Bootle, Kensington and Toxteth are in Liverpool's.

## Why it happens

These figures use the family list's settings (buying at £325,000, default sliders) and show the points each group of areas loses.

| Areas | Points lost on commute | Points lost on everything else | Average score |
|---|---|---|---|
| Inner (20 minutes or less) | about 1.5 | about 9 | about 90 |
| Middle (21 to 40 minutes) | about 6.3 | about 7 | about 86 |
| Outer (over 40 minutes) | 11.1 | about 6.5 | about 82 |

**1. Commute is the biggest single swing.** It counts for 13.6% of a family's score once the life-stage part is included, and it can range from 18 to 100. Outer areas lose about 9 more points on it than inner areas.

**2. The default sliders hide what outer areas do better.** "Meets or beats" gives full marks to any area at or above the slider. At the default settings that is 97% of areas for schools (slider 2), 93% for safety (slider 3) and 81% for green space (slider 3). So an area rated 5 for schools or safety scores the same as one rated 3. Schools carry 14% of a family's score on paper but make almost no difference in practice. Outer areas have higher ratings for green space, safety and quietness, but get little credit for them, while their longer commute counts in full.

Tests that did **not** fix it: dropping nightlife for everyone except young professionals, and smoothing the commute bands (even a much gentler curve). Each moved the family top 10 by about a minute at most.

## The proposal

**Change 1: the life-stage part rewards the area's own ratings.** The life-stage part (32% of the score) would use the area's actual rating for schools, safety, green space and value (a rating of 4 counts as 80, 5 as 100), as it already does for quietness, cafés and culture. The sliders keep working as "meets or beats" in the rest of the score, so they still set your minimum. This is the main fix.

**Change 2: smooth commute curves instead of bands.** The scores at the band edges stay the same (10 minutes = 100, 20 = 85, 30 = 65, 40 = 40), with gradual change in between instead of sudden jumps. Today everything over 40 minutes scores 18. Under the proposal the score falls gradually to 18 at 60 minutes, so a 41-minute commute scores better than a 59-minute one. The Hybrid and Work from home options get the same treatment. On its own this is a small change.

**Change 3: re-set the fit-label thresholds.** Change 1 lowers scores by about 3 points on average. The thresholds would move from 92 / 82 / 65 to **89 / 79 / 63**, so the labels appear about as often as now: the top match is "Excellent" in 59% of searches (58% today), and 51% of all results are "Strong" or better (53% today).

What stays the same: the main weights, the life-stage mixes, the affordability bands, how the sliders work, the filters, and the tie-break.

## What it does to the rankings

Measured with `npm run scoring:compare` over 4,032 typical searches in each city.

| | Same top area | Top-10 areas kept (out of 10) | Average commute of top 10 |
|---|---|---|---|
| Young professional | 86% | 9.2 | 29 → 30 min |
| Family | 45% | 7.1 | **33 → 37 min** |
| First-time buyer | 63% | 8.2 | 29 → 31 min |
| Downsizer | 52% | 7.5 | **34 → 37 min** |
| All searches | 61% | 8.0 | 32 → 34 min |

Families and downsizers see the most change, which is the aim. Young professionals barely change.

### The published "best areas" lists

| City | Families: joins the top 10 | Families: leaves | Downsizers: joins | Downsizers: leaves |
|---|---|---|---|---|
| Greater Manchester | Littleborough, Failsworth | Swinton, Radcliffe | Littleborough | Swinton |
| Liverpool City Region | Allerton, Prenton, Bromborough | Huyton, Baltic Triangle, Toxteth | Aigburth, Wallasey, Rainhill | Huyton, Kensington, Oxton |
| West Yorkshire | Rothwell, Headingley | Dewsbury, Kirkstall | (unchanged) | (unchanged) |
| South Yorkshire | Woodseats, Stannington, Crookes, Crosspool | Darnall, Kimberworth, Gleadless, Barnsley Town Centre | Woodseats, Stannington, Gleadless | Kimberworth, Darnall, Mexborough |
| Tyne and Wear | Newcastle City Centre, Durham City Centre, Longbenton, Forest Hall | Ouseburn, Byker, Jarrow, Hebburn | Gosforth, Durham City Centre, Newcastle Great Park, Longbenton, Dunston | Jarrow, Ouseburn, Hebburn, Westerhope, Low Fell |

The young professional lists are unchanged except for one swap in West Yorkshire and two in Tyne and Wear. First-time buyer lists change slightly in three cities.

Across all family searches, the biggest risers are places such as Little Lever, Shevington and Boothstown (Manchester), Rainhill and Bromborough (Liverpool), Burley-in-Wharfedale, Holmfirth and Hebden Bridge (West Yorkshire), Dodworth, Stannington and Penistone (South Yorkshire), and Ponteland, Forest Hall and Cramlington (Tyne and Wear).

## Side effects and risks

- **Ratings matter more, so their quirks show more.** Newcastle City Centre is rated 5 for schools and 5 for value, so it joins the family list. That says more about the rating than the area. Before going live, check the schools rating for city and town centres, which may be picking up schools that families there wouldn't use.
- **Hand-set ratings carry more weight.** Many ratings are estimates (see `README.md`), and this change makes the differences between them count.
- **Labels shift between life stages.** With the new thresholds the top match is "Excellent" in 49% of family searches (71% today) and 46% of young professional searches (23% today). Overall it's the same as now.
- **Every list and comparison page changes.** Rankings and match scores move on the 25 list pages and the comparison pages. Search engines will see changed pages, which is normal.

## If approved

1. Make the change on a branch, in `src/scoring.js` and `src/bands.js` (about 40 lines).
2. Update `SCORING.md` (the rules and the change history) and `DECISIONS.md`.
3. Run `npm run scoring:compare` and check that the report matches this one, then run `npm run build`.
4. Check the Vercel preview link: the finder in each city, and a few list pages.
5. Merge to `main`.

Changes 1 and 2 can be approved separately. Change 3 goes with change 1, because change 1 is what lowers the scores.
