# Plan: Newcastle (Tyne and Wear) as the fifth city

Status: **approved 10 December 2026**, with the recommended answer to each decision below (commuter towns in, region "Tyne and Wear", Durham as a work location, the draft list as written, and the Metro code change). This follows "Adding a city" in `README.md`; this file only covers what is different for Newcastle. Once the city is live, move anything worth keeping into the README and delete this file, as was done for Leeds.

## The short version

- Address `/newcastle`, about 62 areas, built the same way as Leeds and Sheffield. Every figure is calculated from official data or OpenStreetMap.
- Covers the five Tyne and Wear councils (Newcastle, Gateshead, North Tyneside, South Tyneside and Sunderland), plus nine commuter towns just outside them in Northumberland and County Durham.
- "Where do you work?" with three choices: Newcastle, Sunderland and Durham.
- The tram filter becomes a **Metro** filter ("With a Metro station"). This is the only real code change, and it is small (see "Changes to the code").
- About four sessions of work, as for Sheffield. There are no new paid services, outside services or dependencies.

## Decisions (all approved as recommended)

1. **Include the commuter towns outside Tyne and Wear?** Recommended: yes. Morpeth, Ponteland, Hexham, Cramlington and Durham are where many Newcastle commuters look. This is the same idea as Whitworth (Manchester) and Ilkley (Leeds). The finder's borough menu would show "Northumberland" and "County Durham" alongside the five councils.
2. **Region name.** Recommended: "Tyne and Wear", with page titles using "Newcastle & Tyne and Wear". The alternative is "the North East", but that suggests Teesside is included too, which it isn't.
3. **Durham as a work location.** It is only included if decision 1 is yes. Without it the choices are Newcastle and Sunderland.
4. **The area list below.** Add, remove or rename anything before step 1 runs.

## Draft area list (62)

The list covers every price range and sticks to names locals use. Centres get a postcode at the spot that counts as the centre. Postcodes will be looked up and checked in step 1, not guessed now.

- **Newcastle (17):** Newcastle City Centre, Ouseburn, Jesmond, Sandyford, Heaton, Byker, Walker, Gosforth, South Gosforth, Fenham, Benwell, Elswick, Kenton, Westerhope, Newburn, Kingston Park, Newcastle Great Park
- **North Tyneside (9):** Tynemouth, North Shields, Cullercoats, Whitley Bay, Monkseaton, Wallsend, Killingworth, Longbenton, Forest Hall
- **Gateshead (9):** Gateshead Town Centre, Low Fell, Saltwell, Felling, Whickham, Dunston, Blaydon, Ryton, Birtley
- **South Tyneside (7):** South Shields, Westoe, Cleadon, Whitburn, East Boldon, Jarrow, Hebburn
- **Sunderland (11):** Sunderland City Centre, Ashbrooke, Roker, Seaburn, Fulwell, High Barnes, Southwick, Doxford Park, Washington, Houghton-le-Spring, Hetton-le-Hole
- **Northumberland (6):** Ponteland, Morpeth, Cramlington, Blyth, Hexham, Prudhoe
- **County Durham (3):** Durham City Centre, Chester-le-Street, Consett

Likely to need a postcode for the map point, because Ordnance Survey's point is missing or in an odd spot: Newcastle, Gateshead, Sunderland and Durham centres, Ouseburn, Great Park, Doxford Park, Westoe and Kingston Park. `check-area-list.mjs` will show which ones.

## Work locations

| Choice | Spot (postcode looked up in step 1) |
|---|---|
| Newcastle city centre | Grey's Monument |
| Sunderland city centre | Keel Square |
| Durham city centre | Market Place |

Gateshead isn't a separate choice: its centre is a short walk over the river from Newcastle's.

## Data: what's the same and what's different

The same as Sheffield: Land Registry prices, Indices of Deprivation safety, ONS rents, Ofsted schools, the national rail timetable, OpenStreetMap ratings and green space, the 2021 Census, and Wikimedia photos.

Different:

- **Buses:** the TravelWhiz North East file, `uk-busmetro-NE.gtfs.zip`. It comes from the same source and has the same licence wording as the Yorkshire file used for Leeds and Sheffield, and it is updated daily.
- **Metro and ferry: still to check.** The TravelWhiz README doesn't say whether the North East file includes the Tyne and Wear Metro or the Shields Ferry. This is the first thing to check after downloading: look for Nexus in `agency.txt` and `routes.txt`. If the Metro is missing, Nexus publishes its own timetable data, which would be added as a further folder, as was suggested for Bawtry and Tickhill. Without the Metro, commute times from the coast, Jarrow and Sunderland would come out much too slow.
- **House prices:** `priceCounties` will be Tyne and Wear, Northumberland and County Durham. Step 3 checks the exact spelling of these in the Land Registry file.
- **Schools:** Ofsted's region is "North East". Step 3 checks the exact text in the CSV.
- **Coast:** set `openCountryside: false`, as for Liverpool, so the North Sea isn't counted as green space.
- **OpenStreetMap:** the Geofabrik extracts for Tyne and Wear, Northumberland and Durham.
- **Travel date:** Tuesday 15 December 2026 is probably outside the North East file's 90-day window by the time this is built, because that window rolls forward daily. Pick a normal weekday in January or February 2027 and check it has a normal number of trips.
- **Photos:** `wikiCounties` will be Tyne and Wear, Northumberland and County Durham.

## Changes to the code (needs approval, CLAUDE.md rule 7)

These are needed because Metro stations aren't trams and aren't national rail.

1. **Counting Metro stations.** In OpenStreetMap, Metro stations are tagged as railway stations, not tram stops. So today `osm-ratings.mjs` would count them as **train** stations and find no tram stops. The fix:
   - Take the "train station" flag from the national rail timetable (`rail-stations.mjs`, already used for Manchester), so only stations with national rail trains count.
   - Count Metro stations separately, with a 1 km radius, and store them in the existing `tram` field. That keeps the data layout unchanged (rule 3).
2. **Wording.** Add a setting to each city, `tramLabel` ("Tram stop" by default, "Metro station" for Newcastle). It would be used in the five places that currently say "Tram stop" or "With a tram stop": `App.jsx`, `ResultParts.jsx` and `AreaPage.jsx`. Manchester and Sheffield pages would read exactly as before.

**No scoring changes** (rule 1). The tram filter and tag don't affect scores.

## Steps

The README's "Adding a city" steps, on the `newcastle` branch, committing after each:

1. Write the area list and check the map points. **Stop for approval.**
2. Add the settings to `city.mjs`.
3. Prices, safety, rents and schools.
4. Download the North East bus file, check for Metro and ferry and the trip count on the travel date, then work out commute times.
5. OpenStreetMap ratings and green space, with the Metro change above.
6. Check the map points against OpenStreetMap.
7. Build `areas.json` and the guide extras, and check the Rightmove postcode districts.
8. Choose the photos and the home page card (a Tyne bridges view if a freely licensed one is good enough).
9. Make the pages: `cities.js`, `newcastle.html`, `vite.config.js`, the `/newcastle` rewrite in `vercel.json` (after reading it first, rule 2), and the `tramLabel` wording.
10. Build, preview, check the other four cities haven't changed, update the release checker's expected numbers, push, review the Vercel preview, merge, and resubmit the sitemap.

## Risks

- **The Metro is missing from the bus file.** This would add a download and some work to step 4, but no new service on the website.
- **The Shields Ferry is missing.** It only matters for North Shields to South Shields trips, not trips into Newcastle, so it's acceptable to leave out.
- **Durham's commute and borough.** Durham sits apart from the rest. If it reads oddly in the lists, it can be dropped at step 10 without affecting other areas.
