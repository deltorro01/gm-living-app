# To do

Open items only. When an item is done, mark it `[x]` and add the commit hash. Don't delete it.

## Next

- [x] Check the live site after the latest deploy: the home page city chooser, `/manchester`, `/liverpool`, the results map, the area guide pages, the favicon and the share images. (`3c9da6e`)
- [x] Review the Leeds preview (branch `leeds`), then merge it into `main` and check `/leeds` on the live site. (`71f1720`)
- [ ] Decide the product name (see `DECISIONS.md`).

## Clean-up (once confirmed unused)

- [ ] Delete the old `Images/` folder at the project root. It is no longer referenced, and `public/images/manchester.jpg` replaces it.
- [ ] Delete `public/favicon.svg`. It is no longer referenced, and `public/favicon-pin.svg` replaces it.

## Decisions needed

- [ ] Commute option names: the app says "Hybrid" and "Work from home", the handover says "MediaCity / Salford Quays" and "Remote / flexible".
- [x] Leeds area list: approve the draft of about 60 areas Approved: 65 areas, in `scripts/data/leeds/area-list.json`. (`978c91e`)
- [x] Leeds work locations: approve commute times to five centres (Leeds, Bradford, Wakefield, Huddersfield, Halifax) and the "Where do you work?" choice in the finder. This changes which journey time feeds the commute score, so it needed sign-off. Approved and built. (`b052f84`)
- [ ] Non-negotiables: the app has tram-only and train-only settings. The handover lists seven requirements, and the rest are not implemented. Adding any changes rankings.

## Data

- [x] Green space for Liverpool: calculated from OpenStreetMap by `osm-ratings.mjs`. (`426bfc5`)
- [x] Green space for Manchester: calculated from OpenStreetMap, including unmapped countryside, within 1.5 km (`green-space-osm.mjs`). (this commit)
- [x] Green space for Liverpool and Leeds: recalculated within 1.5 km (Leeds also counts unbuilt countryside; Liverpool doesn't, because of the coast). (this commit)
- [ ] Review Wythenshawe (now 1) and Heaton Moor (now 1) green space: possibly harsh, because grass verges and nearby parks fall outside what is mapped or measured.
- [x] Manchester train station flags: worked out from the national rail timetable (`rail-stations.mjs`); 17 areas changed. (this commit)
- [ ] Leeds: Haworth is marked as having a train station, but Haworth and Oakworth are on the Keighley & Worth Valley heritage railway. Check Leeds and Liverpool station flags against the timetable the same way (Liverpool needs a rail timetable that includes Merseyrail).
- [ ] Manchester borough rents: the differences between areas are hand-set (Ancoats £1,930, Northern Quarter £1,870, Didsbury £1,810, Chorlton £1,630). Check them against a source, for example by modelling them from house prices as Liverpool's are. They affect the young professional rankings.
- [x] Greater Manchester nightlife, cafés and culture ratings are still hand-set; the other four cities' are calculated from OpenStreetMap (`osm-ratings.mjs`). Measured: counts within 1 km favour town centres (Stockport, Bolton, Oldham) over places like Chorlton and Didsbury, and made the young professional list worse. Kept hand-set (see `DECISIONS.md`). (this commit)
- [ ] The other cities' young professional lists include several town centres (Wakefield, Huddersfield and Bradford; Barnsley and Rotherham; Sunderland and South Shields). Their nightlife, café and culture ratings come from the same 1 km counts, which may be why. Worth a look: for example, a measure less driven by town-centre density.
- [ ] Refresh figures when new official data is published, using the steps in `README.md`.

## Later

- [x] Add Leeds (West Yorkshire) as the third city: 65 areas, five work locations, photos and pages, on the `leeds` branch. (`978c91e` to `43a5d86`)
- [ ] Leeds: swap the home page card and share image (now the Trinity Leeds area photo) for a wider view of the city, if a good freely licensed one turns up.
- [ ] Leeds: when the Bus Open Data site is back, consider re-running the commute times with its own Yorkshire GTFS instead of the TravelWhiz copy (see `README.md`).
- [x] Add Sheffield (South Yorkshire) as the fourth city: 62 areas, guides, lists and comparisons. (`28b5c0e`)
- [ ] Sheffield: swap the Sheffield City Centre area photo (now the Catholic Cathedral nave) for a street scene if a better one turns up.
- [ ] Sheffield commutes: Bawtry and Tickhill come out very slow because their main buses into Doncaster are in the East Midlands timetable, which was not used (owner chose to keep it as is, Dec 2026). Adding TravelWhiz `uk-busmetro-EM.gtfs.zip` to `commute.mjs` would fix it.
- [x] Add Newcastle (Tyne and Wear) as the fifth city: 62 areas, Metro stations, guides, lists and comparisons. (`3c4ccf7`)
- [ ] Resubmit `sitemap.xml` in Google Search Console for the new Newcastle pages (owner).
- [ ] Page titles: "Living in Heaton" (Leeds and Newcastle), Bramley and Whiston are shared by two cities. Consider adding the city to a guide title when its area name exists in another city (changes existing titles, so ask first).
- [ ] Improve the scoring approach, with a plan and sign-off first (see `SCORING.md`).
  - [x] A comparison tool to measure any proposal: `npm run scoring:compare` (see "Testing a scoring change" in `SCORING.md`). (`da3d257`)
  - [x] Sign off (or not) `SCORING-PROPOSAL.md`: life-stage part rewards ratings, smooth commute curves, new label thresholds. Fixes families being steered towards the centre. Approved and built. (`7c762e0`)
  - [x] Check the schools rating for city and town centres (Newcastle City Centre is rated 5, so it now makes the family list). Checked: centres are rated about average (mostly 3), and Newcastle's 5 is real but stretched by the ranking. The real cause was flats, fixed by the family-homes factor. (`4bd212d`)
  - [x] Student areas (Jesmond, Hyde Park, Headingley, Broomhill) near the top of the family lists: the family score is now cut for areas with over 20% students. (`1f2caf6`)
  - [ ] Possible later: the 1 to 5 ratings from official data are rankings within each city, so tiny differences at the top can become a whole point (Newcastle City Centre 3.68 = 5, Jesmond 3.54 = 4). Fixed score bands instead would change data in every city; ask first.
  - [x] Check the family changes (family homes and student areas) on the Vercel preview (branch `family-homes`), then merge to `main`. (`b3973ff`)
  - [x] Young professionals: Northern Quarter and Ancoats ranked 75th and 84th. The life-stage part now uses the nightlife rating, and Manchester's list uses £1,600. (`8252349`)
  - [x] Young professionals: Stalybridge in Manchester's top 10. For young professionals, the life-stage fit now counts 45% instead of 32%. (`7fdf8db`)
  - [ ] Possible later: a 45% life-stage weight for every life stage. Most lists improved when measured, but the fit labels would need re-setting ("Excellent" fell from 59% to 51% of searches).
  - [x] Check the young professional changes on the Vercel preview (branch `young-professionals`), then merge to `main`. (`20a3525`)
  - [x] Check the updated lists and finder on the Vercel preview, then merge `scoring-compare-tool` to `main`. (`aebee01`)
  - [ ] Resubmit `sitemap.xml` in Google Search Console, as the list and comparison pages have changed (owner, optional).
