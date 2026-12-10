# How the match score works

This document describes how each area's match score is calculated in `src/scoring.js` (used by the finder in `src/App.jsx` and by the "best areas" lists). Any change to these rules changes the rankings, so it should be agreed and tested before it is made (see "Change history" at the end).

## Overview

Each area gets a score from 0 to 100. Areas are sorted from highest to lowest score. If two areas have the same score, the one with the shorter commute (`commuteCityMinutes`: to the city centre, or to the chosen work location where a city has several, see below) ranks higher.

The final score is a weighted total of these parts:

| Part | Weight |
|---|---|
| Affordability | 18% |
| Life-stage fit | 32% (young professionals: 45%) |
| Commute | 11% |
| Safety | 8% |
| Nightlife | 7% |
| Green space | 7% |
| Value for money | 7% |
| Schools | 6% |
| Cycling | 4% |

The weights add up to 100%. For young professionals, the life-stage fit is 45%, and the other parts are scaled down in the same proportions to make up the other 55% (affordability 14.6%, commute 8.9%, and so on). The shared parts reward suburban qualities such as green space, value and schools, which matter less to young professionals. At 32%, cheap commuter suburbs outranked the city centres. The weights are `DEFAULT_LIFE_STAGE_WEIGHT` and `LIFE_STAGE_WEIGHT` in `src/scoring.js`.

## Lifestyle sliders: how a rating is matched

Each lifestyle slider (1 to 5) is compared with the area's rating for that category (1 to 5). There are two rules.

**Meets or beats** (green space, value for money, schools, safety, cycling): the slider is treated as "at least this good".

- An area rated at or above the slider scores 100.
- Each point below the slider loses 22: **Match = 100 − (22 × shortfall)**, limited to 0 to 100. One point short scores 78, two 56, three 34, four 12.
- For example, with green space set to 3, areas rated 3, 4 and 5 all score 100, and an area rated 2 scores 78.

**Closest match** (nightlife only): the slider is treated as "about this much".

- **Match = 100 − (22 × difference)**, limited to 0 to 100, where the difference can be above or below the slider.
- This keeps a low nightlife setting meaningful: someone who sets it to 1 prefers quieter areas, and an area rated 5 for nightlife scores 12.

## Affordability

The area's average cost is divided by the user's budget:

| Cost as a share of budget | Score |
|---|---|
| 100% or less (within budget) | 100 |
| 100% to 110% | 78 |
| 110% to 120% | 55 |
| 120% to 135% | 30 |
| Over 135% | 8 |

If the budget is zero or missing, the score is 50.

## Commute

The score depends on the commute preference the user chooses:

Journey time is scored on a smooth curve: the score is fixed at a few points, and changes gradually in a straight line between them. Before the first point and after the last, it stays the same. So one extra minute never causes a sudden jump.

- **City centre** (shown as the city centre's name, or "Every day" where a city has work locations): 10 minutes or less = 100, 20 minutes = 85, 30 minutes = 65, 40 minutes = 40, 60 minutes or more = 18. For example, 25 minutes scores 75 and 50 minutes scores 29.
- **Hybrid:** a blend of value (35%), green space (25%), cycling (10%) and commute time (30%). Unlike the sliders, these use the area's raw rating, not a match against a slider setting. The commute part gives 85 at 20 minutes or less, 65 at 30, 45 at 40, and 25 at 60 minutes or more.
- **Work from home:** a blend of green space (40%), quietness (40%) and commute time (20%). The commute part gives 70 at 25 minutes or less, 55 at 35, and 35 at 55 minutes or more.

The points are in `COMMUTE_CURVES` in `src/scoring.js`.

### Work locations ("Where do you work?")

Some city regions have several big centres. A city can list work locations in `src/cities.js` (`workLocations`), and each area then has a journey time to each one (`commuteMinutes` in `areas.json`). The visitor picks one under "Where do you work?", and its journey time is used in place of `commuteCityMinutes` everywhere: in all three commute options above, the tie-break, the explanations and the labels. The bands and weights are the same. The first location in the list is the default. Cities without work locations (Manchester, Liverpool) are not affected. See `src/workLocation.js`.

## Life-stage fit

The life-stage score combines the other parts using different weights for each stage. Here, schools, safety, green space, value and nightlife use the **area's own rating** (1 to 5, counted as 20 to 100), as quietness, cafés and culture always have, rather than the match against the slider. So an area rated 5 for schools does better for families than one rated 3, even when both meet the slider, and an area rated 5 for nightlife does better for young professionals than one rated 3. The slider matches still count in the rest of the score: the sliders still set your minimum, and a low nightlife setting still favours quieter areas. Affordability and commute use the same scores as elsewhere.

- **Young professional:** nightlife 30%, cafés 20%, culture 18%, commute 15%, safety 10%, value 7%.
- **Family:** schools 26%, safety 24%, green space 18%, quietness 18%, commute 8%, affordability 6%. Together these make up 88%, and **family homes** the other 12% (so schools count 22.9%, safety 21.1%, and so on).

**Family homes** asks whether an area has houses or is mostly flats. It uses the share of Land Registry sales that are houses (`homeTypes` in `areas.json`). An area where at least 70% of sales are houses gets full marks; below that the score falls in proportion (35% houses scores 50, 7% scores 10). So it only marks down flat-heavy areas, such as city centres, Salford Quays or Sandyford. It applies to families only, because many downsizers choose flats.

**Student areas** are then marked down for families. The figure used is the 2021 Census share of residents aged 16 and over who are full-time students, across neighbourhoods within 1.5 km (`census.students` in `areas.json`). Up to 20% students, nothing changes. Above that, the family score is cut steadily, up to 30% off at 50% students or more. For example, Jesmond (47%) loses 27%, Heaton (33%) 13%, and Crosspool (27%) 7%. The cut starts at 20% because the Census figure includes sixth-formers and nearby student streets. The settings are in `STUDENT_AREA` in `src/scoring.js`.
- **First-time buyer:** affordability 28%, value 24%, safety 20%, commute 14%, cafés 7%, green space 7%.
- **Downsizer:** quietness 28%, safety 24%, green space 20%, affordability 12%, commute 8%, schools 8%.

## Must-haves (filters)

The "Must-haves" in the "Refine your results" panel hide areas instead of changing scores:

- **Within my budget:** hides areas that cost more than the budget.
- **With a tram stop / With a train station:** hides areas without one.
- **Borough:** shows one borough only.

Filters never change an area's score, so an area's match is the same whether or not a filter is on.

## Fit labels

Each score gets a label, used on the result cards and as the map colour (`src/bands.js`):

| Score | Label |
|---|---|
| 89 to 100 | Excellent fit |
| 79 to 88 | Strong fit |
| 63 to 78 | Good fit |
| Below 63 | Worth a look |

The explanations under each result also use the life-stage score: "Strong fit for families" (or another life stage) at 80 or more, and "Weaker fit" below 60 (`src/explain.js`).

## Known limitations

- The weights, life-stage mixes and commute curves are fixed in the code and have not been validated against real data.
- The Hybrid and Work from home commute options use raw ratings rather than the sliders.
- Because the life-stage part uses the areas' own ratings, a rating that is off shows up in the rankings. For example, Newcastle City Centre is rated 5 for schools. Its average Ofsted score (3.68) is barely above Jesmond's (3.54, rated 4), because the 1 to 5 rating is a ranking within the city, so small differences at the top can become a whole point.

Any change to these rules will change existing rankings, so it should be agreed and tested before it is made.

## Testing a scoring change

Before proposing a change, measure it with the comparison tool. It runs every city through 4,032 typical settings (life stages, budgets, commute options, slider sets and work locations), once with the scoring on `main` and once with the scoring in your working copy, and reports what moves. Both runs use the same area data.

1. Work on a branch, and edit `src/scoring.js` (and `src/bands.js` if the fit labels change).
2. In the project folder, run `npm run scoring:compare`. It takes a few seconds and prints one line per city.
3. Read `scripts/scoring/out/report.md`. It shows how many rankings change, the areas that rise and fall most for each life stage, whether results move towards or away from the centre, how often the top match is "Excellent", and the published "best areas" lists before and after.

Add `-- --base HEAD` to compare with your last commit instead of `main`. The tool only reads files, and the report is not committed. With no change, it should say every ranking is unchanged.

## Change history

- **November 2026:** green space, value for money, schools, safety and cycling changed from "closest match" to "meets or beats". Affordability changed so that any area within budget scores 100; previously areas at 75% of budget or less scored 78 and those at 75% to 90% scored 90. The weights did not change.
- **November 2026:** the tram and train "must-have" buttons, which added 5 points to areas with access and took 10 from those without, were merged into the tram and train filters, which hide areas without access. Among the areas shown, the order is the same as before, except where the old bonus pushed several areas to 100 and they tied. The fit-label thresholds were raised from 85 / 72 / 58 to 92 / 82 / 65, so the labels appear about as often as before the scoring change: across a range of typical settings the best match is "Excellent" about 60% of the time (66% before), and about half of all results are "Strong" or better (52% before).
- **November 2026:** added the "Where do you work?" choice for cities with several work locations (first used for West Yorkshire: Leeds, Bradford, Wakefield, Huddersfield, Halifax). It changes which journey time feeds the existing commute bands; the bands and weights did not change. Manchester and Liverpool results were checked and are identical before and after.
- **December 2026:** families were being steered towards inner areas. Commute was the biggest swing, and at the default sliders almost every area got full marks for schools (97%) and safety (93%), so outer areas got little credit for their better ratings. Three changes, measured with `npm run scoring:compare` (see `SCORING-PROPOSAL.md`):
  - The life-stage part now uses the area's own ratings for schools, safety, green space and value.
  - Commute bands became smooth curves, with the same scores at the old band edges.
  - The fit-label thresholds moved from 92 / 82 / 65 to 89 / 79 / 63, and the "Strong fit for …" / "Weaker fit" explanation cut-offs from 85 / 65 to 80 / 60, so they appear about as often as before.

  Across typical searches, the average commute of the family top 10 rose from 33 to 37 minutes (downsizers 34 to 37), and the top match is "Excellent" in 59% of searches (58% before). The main weights and life-stage mixes did not change.
- **December 2026:** added **family homes** to the family score (12%, with the rest of the family mix scaled to 88%). Newcastle City Centre was on the Tyne and Wear family list because it was scored at its typical price, which is mostly flats (88% of sales), even though a terraced house there costs about £285,000. Only the 27 areas where under 70% of sales are houses are marked down. The other life stages are unchanged. In typical family searches the top area stays the same 80% of the time, and 9.4 of the top 10 stay. On the published family lists, Tyne and Wear loses Newcastle City Centre and Forest Hall (now 11th) and gains Heaton and Gosforth, and Greater Manchester swaps Failsworth for Swinton. The top match is "Excellent" in 62% of searches (59% before), so the label thresholds were not changed.
- **December 2026:** student areas marked down for families (see "Life-stage fit"). Student areas such as Jesmond (1st in Tyne and Wear), Hyde Park, Headingley and Broomhill were near the top of the family lists: their ratings look good on paper, but the scoring never looked at who lives there. Areas with 20% students or fewer are not changed, and the other life stages are unchanged. Together with family homes, compared with before both changes: in typical family searches the top area stays the same 77% of the time, and 9.2 of the top 10 stay. The top match is "Excellent" in 61% of all searches (59% before). Family lists:
  - Tyne and Wear: Jesmond, Sandyford, Newcastle City Centre and Durham City Centre out; Gosforth, Low Fell, Jarrow and Newcastle Great Park in.
  - West Yorkshire: Hyde Park and Headingley out; Kirkstall and Castleford in.
  - South Yorkshire: Broomhill and Crookes out; Gleadless and Barnsley Town Centre in.
  - Liverpool City Region: Kensington out, Rainhill in.
  - Greater Manchester: Failsworth out, Swinton in.
- **December 2026:** young professionals: the life-stage part uses the area's own nightlife rating, not the match against the nightlife slider. With the default slider of 3, lively areas rated 5 were losing points as young professional areas. Northern Quarter was 75th of 86 for young professionals and Ancoats 84th, despite the best young professional fit in Greater Manchester. The other life stages are unchanged. In typical young professional searches the top area stays the same 46% of the time, and 7.9 of the top 10 stay. The centres of Liverpool, Leeds, Sheffield and Newcastle move to 1st. Across all searches the top match is "Excellent" 59% of the time (61% before), so the thresholds were not changed. At the same time, Greater Manchester's young professional list moved from £1,300 to £1,600 a month (a list setting, not a scoring change, in `listSettings` in `src/cities.js`), because Manchester rents are higher.
- **December 2026:** for young professionals, the life-stage fit went from 32% to 45% of the score, with the other parts scaled down to fit. At £1,600 Stalybridge, with one of the weakest young professional fits in Greater Manchester (49 against Northern Quarter's 93), was still in the top 10, because it is cheap, well connected and gets full marks on the shared parts. The other life stages are unchanged. Together with the nightlife change above, compared with before both: in typical young professional searches the top area stays the same 32% of the time, and 7.1 of the top 10 stay. The top match is "Excellent" in 60% of all searches (61% before). The Greater Manchester young professional list is now Northern Quarter, Levenshulme, Chorlton, Fallowfield, Heaton Moor, Stockport, Salford Quays, Stretford, Ancoats and Prestwich. Elsewhere, Hillsborough replaces Chapeltown in South Yorkshire and Sunderland City Centre replaces Gateshead Town Centre in Tyne and Wear. A 45% weight for every life stage was also measured: most lists improved, but "Excellent" fell to 51% of searches, so it was left for later.
