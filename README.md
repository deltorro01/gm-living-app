# Where Should I Live? (Greater Manchester, Liverpool City Region, West Yorkshire and South Yorkshire)

A React web app that helps people find the best area to live in, based on their life stage, budget, commute and lifestyle priorities. It ranks areas by match score in four city regions:

- **Greater Manchester:** 86 areas, at `/manchester`.
- **Liverpool City Region:** 55 areas, at `/liverpool`.
- **West Yorkshire:** 65 areas, at `/leeds`, with commute times to five work locations (Leeds, Bradford, Wakefield, Huddersfield and Halifax).
- **South Yorkshire:** 62 areas, at `/sheffield`, with commute times to four work locations (Sheffield, Doncaster, Rotherham and Barnsley) and Supertram stops.

## Running the app locally

You need Node.js installed.

1. Open a terminal in the project folder.
2. Install the packages: `npm install`
3. Start the development server: `npm run dev`
4. Open the address shown in the terminal (usually http://localhost:5173).

To create the production build, run `npm run build`. The output goes to the `dist` folder.

To look at the finished build, including the area guide pages, run `npm run preview` after building and open http://localhost:4173. The preview server is set up (in `vite.config.js`) to open addresses such as `/leeds/shipley` and `/privacy` the same way Vercel does.

## Where things live

- `src/App.jsx`: the app, including the preference form, scoring, filters and results.
- `src/explain.js`: the plain-English "Why this match?" reasons for each area.
- `src/ResultParts.jsx`: the "Why this match?" panel, the Compare button and the comparison table.
- `src/bands.js`: the fit labels (Excellent, Strong, Good, Worth a look) and their score thresholds and map colours.
- `src/urlState.js`: keeps the settings, filters and compared areas in the web address so results can be shared.
- `src/AreaMap.jsx`: the results map (Leaflet with OpenStreetMap tiles). It only downloads when someone opens the map.
- `src/styles.css`: all styling. Headings use Montserrat and all other text uses Hind. Both fonts are self-hosted through the `@fontsource-variable/montserrat` and `@fontsource/hind` packages and imported at the top of this file, so visitors' browsers never contact Google Fonts. Keep it that way: loading them from Google would send visitors' details to Google before they accept cookies, and would need the Content-Security-Policy and privacy notice changed.
- `src/cities.js`: settings for each city (name, region, web address, city-centre point, transport operator, map centre, home page photo, and `workLocations` where a city has several). Adding a city starts here (see "Adding a city" below).
- `src/workLocation.js`: "Where do you work?" for cities with several work locations (West Yorkshire). It swaps the chosen place's journey time in before scoring; cities without work locations are unaffected. See `SCORING.md`.
- `src/cityData.js` and `src/ssr-entry.jsx`: load each city's data, in the browser and at build time.
- `src/data/<city>/areas.json`: each city's area dataset, for example `src/data/manchester/areas.json`. Edit this to change area data.
- `index.html` and `src/HomePage.jsx`: the home page, where visitors choose a city. It is built as a plain page with no app JavaScript. Each city card's photo and credit are set in `src/cities.js` (`homePhoto`). `public/home-redirect.js` sends old shared links such as `/?rent=1200` on to `/manchester`, because the home page used to be the Manchester finder.
- `manchester.html`, `liverpool.html`, `leeds.html` and `sheffield.html`: the city pages served at `/manchester`, `/liverpool`, `/leeds` and `/sheffield`. Each has its own title, description and share image, and fallback text listing every area by borough (the build turns these names into links). Each one is listed in `vite.config.js`.
- `vercel.json`: routing for the city pages, and the security headers sent with every page. The Content-Security-Policy lists the only outside places the site may load from (Google Analytics and OpenStreetMap map tiles). If you add another outside service, such as a font, video or new analytics tool, add it there too or the browser will block it.
- `public/`: files served as they are, such as the favicon, robots file and the city share images (`images/manchester.jpg`, `images/liverpool.jpg`; Leeds and Sheffield reuse one of their area photos).
- `SCORING.md`: how the match score is calculated.
- `src/AreaPage.jsx`: the guide page for each area (for example `/manchester/ancoats`). These are plain pages built at build time and load no JavaScript.
- `src/guides.js`, `src/BestAreasPage.jsx`, `src/ComparePage.jsx`: "best areas" lists (for example `/manchester/best-areas-for-families`, five per city) and side-by-side comparisons of neighbouring areas (for example `/manchester/compare/sale-vs-timperley`, each area with its two nearest neighbours). Built at build time like the area guides. The lists rank areas with the finder's own scoring (`src/scoring.js`, shared with `src/App.jsx`), using the settings each list page states, so they always agree with the finder. A city can change a list's settings with `listSettings` in `src/cities.js` (Manchester's young professional list uses a £1,600 rent budget). New cities get them automatically.
- `src/areaSummary.js`: the "at a glance" lines on each guide (good for, worth knowing, compared with the typical area), the character tags under the area name (`areaTags`: rules and thresholds are listed in the file), and the "Who lives here" summary (`whoLivesHere`). All worked out from the area's ratings and figures; none affect scores.
- Each area's `homeTypes` (share of sales and typical price by type of home, from Land Registry) and `nearby` (bars and pubs, cafés and venues within 1 km, and train stations within about a mile, from OpenStreetMap) are shown on the guides only, never used for scoring. `scripts/data/add-guide-extras.mjs --city=<city>` adds them from `house-prices.json` and `osm-ratings.json`. Station names are only listed where the area's `train` field is true. It also adds `census` (2021 Census shares: age mix, households with children, owners and renters, students, retired, travel to work) from `census.json` when `scripts/data/census.mjs <folder> --city=<city>` has been run. That needs five Nomis bulk downloads (TS007A, TS003, TS054, TS061, TS066 from nomisweb.co.uk/sources/census_2021_bulk), each unzipped into a subfolder named after it.
- "See what locals say" on each guide links to a Reddit search of the city's group (`subreddit` in `src/cities.js`) and to the area on Google Maps. They are plain links: nothing loads from those sites, so the security headers and privacy notice don't change.
- `src/data/<city>/areaPhotos.json` and `public/images/areas/` (Manchester) or `public/images/areas/<city>/` (other cities): the photo shown on each area guide, with its photographer and licence for the credit line. The photos are from Wikimedia Commons under Creative Commons or public domain licences, so the credit must stay with each photo.
- `src/site.js`: site name, copyright year and the contact email used by the footer and privacy notice. While the contact email is the `@example.com` placeholder, builds on the live (production) site stop with an error.
- `src/SiteHeader.jsx`: the header on every page: the purple pin logo, the site name, and a menu with Home and a Cities drop-down. The Cities list comes from `src/cities.js`, so a new city appears there automatically. The drop-down is a plain `<details>` element, so it works on pages that load no JavaScript.
- Header search: the box in `src/SiteHeader.jsx` is a plain form that goes to `/areas` (`src/AllAreasPage.jsx`, every area by city and borough). `public/search.js`, loaded on every page like the cookie banner, adds suggestions as you type: it downloads `/search-index.json` (cities, boroughs and areas, written at build time from `src/searchIndex.js`) the first time someone clicks into the box, and matches in the browser, so nothing typed is sent anywhere. On `/areas?q=...` it narrows the list. New areas and cities appear automatically.
- `src/SiteFooter.jsx`: the footer on every page (copyright, Privacy, Cookie settings and Contact links).
- `public/consent.js`: the cookie banner. Google Analytics only loads after a visitor clicks "Accept"; "Reject" is just as easy, the choice is remembered in the browser, and "Cookie settings" in the footer reopens the banner. The Google Analytics ID lives here, not in the HTML pages.
- `src/PrivacyPage.jsx`: the privacy notice at `/privacy`. Update it if the site starts using another service that handles visitors' information.
- `src/slug.js`: turns area names into page addresses (`Hale Barns` becomes `/manchester/hale-barns`).
- `scripts/prerender.mjs`: runs after `vite build`. It writes the app's HTML into the home and city pages so search engines can read it, links the area names on each city page, writes the area guide pages to `dist/<city>/<area>/index.html`, the "best areas" lists to `dist/<city>/best-areas-for-<who>/` and the comparisons to `dist/<city>/compare/<a>-vs-<b>/`, and writes `dist/sitemap.xml`. The sitemap is generated, so there is no `public/sitemap.xml` to edit.
- `scripts/data/`: scripts that calculate figures from official data (see "Data sources" below).
- `scripts/scoring/compare.mjs` (`npm run scoring:compare`): shows how a scoring change would move the rankings, by comparing the scoring on `main` with your working copy. See "Testing a scoring change" in `SCORING.md`.

## Data sources

House prices, rents, safety, schools and commute times come from official open data, and green space from OpenStreetMap. The other ratings (nightlife, cafés, culture, quietness, value, cycling, driving) are hand-set estimates.

- **Map points (`lat`, `lng`):** Ordnance Survey Open Names, via postcodes.io. A few areas need a manual choice; these are listed in `scripts/data/fetch-locations.mjs`.
- **House price (`averageHousePrice`):** the median price of standard sales within 1.5 km of the area's point over 12 months, from HM Land Registry Price Paid Data. Contains HM Land Registry data © Crown copyright and database right 2026, licensed under the Open Government Licence v3.0.
- **Safety (`safety`):** the crime domain of the English Indices of Deprivation 2025 (Ministry of Housing, Communities and Local Government), averaged over the neighbourhoods within 1.5 km. Areas are put in order by crime level and given the same spread of 1 to 5 ratings as before, so a 5 means "among the safest of these areas", not "among the safest in England". police.uk is not used because it has almost no Greater Manchester Police data.
- **Rent (`averageRent`):** the ONS Price Index of Private Rents gives an average rent for each borough only. Each borough's areas are scaled so they average the ONS figure; the differences between areas within a borough are still estimates.
- **Schools (`schools`):** Ofsted's state-funded schools inspections and outcomes data. Each school is scored from its new report card if it has one, otherwise its older grade (Outstanding 4.5, Good 3.25, Requires improvement 2, Inadequate 1 on a 1 to 5 scale). Primary schools within 2 km and secondary schools within 3 km are averaged, weighted by pupil numbers, then ranked within the 86 areas like safety.
- **Commute (`commuteCityMinutes`):** time on board buses, trams and trains to Piccadilly Gardens, averaged over departures between 07:30 and 08:30 on a weekday (1 December 2026), worked out by `commute.mjs` from the TfGM timetable (GTFS) together with trains from the national rail timetable (`timetable_full.zip` from the Rail Data Marketplace, converted by `cif-to-gtfs.mjs`). People are assumed to walk up to 1.2 km to a stop or station, so places further from a station (such as Shevington and Timperley) get a bus-based or bus-and-train time. Door-to-door times (including walking and waiting) are recorded in `dataSources`. Timetable data from Transport for Greater Manchester and the Rail Delivery Group.
- **Green space (`greenSpace`):** the share of land within 1.5 km of the area's point that is green or open countryside, worked out by `green-space-osm.mjs` from the Geofabrik Greater Manchester extract of OpenStreetMap. Green means parks, playing fields, woods, fields, heath, meadows, allotments and cemeteries. Open countryside means land with no mapped use and no building within 75 m, because many fields and moors around Greater Manchester have never been mapped. Water and built-up land don't count. The 1.5 km circle catches big parks just beyond 1 km, such as Sale Water Park and Pennington Flash. Areas are ranked like safety. Map data © OpenStreetMap contributors, Open Database Licence. (The older `greenspace.mjs`, which used OS Open Greenspace, is no longer used: it left out open countryside.)
- **Train station (`train`):** whether a national rail station with scheduled trains is within 1.6 km (about a mile) of the area's point, worked out by `rail-stations.mjs` from the converted national rail timetable. Heritage lines (East Lancashire Railway at Ramsbottom, Bury and Heywood) and Metrolink stops don't count; `tram` covers Metrolink. The area guides list these stations, nearest first.
- Each area's `dataSources` field records the exact basis for its figures.

To refresh the figures, download these into one folder outside the project: the Land Registry yearly files (`pp-YYYY.csv`), File 7 of the Indices of Deprivation, the ONS Price Index of Private Rents spreadsheet (unzip it into a subfolder), the Ofsted state-funded schools inspections CSV, the TfGM GTFS zip (unzipped) and the national rail timetable (`timetable_full.zip`, unzipped). Change the months or dates at the top of `house-prices.mjs` and `commute.mjs` if needed, then run:

1. `node scripts/data/fetch-locations.mjs`
2. `node scripts/data/house-prices.mjs <folder>`
3. `node scripts/data/safety.mjs <folder>`
4. `node scripts/data/rents.mjs <unzipped rents spreadsheet folder>`
5. `node scripts/data/schools.mjs <Ofsted CSV>`
6. `node scripts/data/cif-to-gtfs.mjs <unzipped rail timetable> <rail output folder>`, then `node scripts/data/commute.mjs <unzipped TfGM GTFS folder> <rail output folder>`. Check the travel date (1 December 2026 by default) still has a normal number of trips in newer timetables, or set `travelDate` for Manchester in `city.mjs`.
7. `node scripts/data/green-space-osm.mjs <unzipped Geofabrik Greater Manchester folder>`
8. `node scripts/data/rail-stations.mjs <rail output folder>` (the same converted rail timetable as step 6)
9. `node scripts/data/apply.mjs` to preview, then `node scripts/data/apply.mjs --write` to update `src/data/manchester/areas.json`, then `node scripts/data/add-guide-extras.mjs` to refresh the guides' station lists.

Whitworth is in Rossendale (Lancashire), just outside Greater Manchester, but is kept under Rochdale in the dataset because that is its post town.

### Liverpool City Region (and other new cities)

The scripts take `--city=liverpool`. Settings for each city (which Land Registry counties to read, the city-centre point, the timetable date, hand-set Rightmove postcode districts) are in `scripts/data/city.mjs`. Manchester's results go to `scripts/data/out/`, other cities' to `scripts/data/out/<city>/`. Liverpool's area list is `scripts/data/liverpool/area-list.json`, and its map points are in `scripts/data/out/liverpool/locations.json` (a few set by hand).

Unlike Manchester, every Liverpool figure is calculated; none are hand-set:

- **House prices, safety, rents, schools:** the same sources as Manchester. Rents start from the ONS borough average, and the differences between areas are estimated from local house prices.
- **Commute:** buses and ferries from the Bus Open Data Service timetable (GTFS) and trains from the national rail timetable (`timetable_full.zip` from the Rail Data Marketplace, converted by `cif-to-gtfs.mjs`), to Church Street / Liverpool ONE.
- **Nightlife, cafés, culture, quietness, cycling, driving, train station:** counted from OpenStreetMap by `osm-ratings.mjs`, using the free Geofabrik shapefile extracts for Merseyside and Cheshire. © OpenStreetMap contributors, Open Database Licence.
- **Green space:** mapped green land within 1.5 km, from `green-space-osm.mjs` with the same Merseyside and Cheshire extracts. Unlike Manchester and Leeds, unmapped unbuilt land is **not** counted as countryside (`openCountryside: false` in `city.mjs`), because the sea and the Mersey estuary are blank in the map data too and would count as green. Geofabrik's files are at `download.geofabrik.de/europe/united-kingdom/england/<county>/<county>-latest-free.shp.zip`.
- **1 to 5 ratings:** areas are put in order by each measure, then given the same spread of ratings Manchester has, so a rating means roughly the same in both cities.
- **Rightmove links:** each area's main postcode district (for example L7), because place names alone can open the wrong town.

To refresh: run `house-prices.mjs`, `safety.mjs`, `rents.mjs` and `schools.mjs` as above with `--city=liverpool`, then `cif-to-gtfs.mjs <unzipped rail timetable> <output folder> --city=liverpool`, `commute.mjs <bus GTFS folder> <rail GTFS folder> --city=liverpool`, `osm-ratings.mjs <extract folders> --city=liverpool`, `green-space-osm.mjs <extract folders> --city=liverpool`, and finally `build-city.mjs --city=liverpool` followed by `add-guide-extras.mjs --city=liverpool`, which writes `src/data/liverpool/areas.json`.

### West Yorkshire (Leeds)

Built the same way as Liverpool, with `--city=leeds`. Every figure is calculated. The area list is `scripts/data/leeds/area-list.json`, checked by `check-area-list.mjs`. Settings are in `scripts/data/city.mjs`. The differences from Liverpool:

- **Work locations:** commute times are worked out to five centres: Leeds (Briggate), Bradford (Centenary Square), Wakefield (the Bull Ring), Huddersfield (St George's Square) and Halifax (the Piece Hall). They are stored per area in `commuteMinutes`, and the visitor picks one under "Where do you work?". `commuteCityMinutes` is the Leeds time.
- **Commute data:** trains from the national rail timetable (Rail Delivery Group). Buses from the Yorkshire "Bus, Metro & Tram" GTFS from TravelWhiz (https://github.com/travelwhiz-ltd/GB-Bus-Train-Metro-GTFS, file `uk-busmetro-Y.gtfs.zip`), which is built daily from Bus Open Data and Traveline TNDS. It was used because the Bus Open Data download site was down. Its README says the data is CC BY 4.0 (its LICENSE file says CC0), so it is credited here: bus timetable data from TravelWhiz GB Bus/Metro GTFS, CC BY 4.0, derived from Bus Open Data and Traveline TNDS (Open Government Licence v3.0). Bus Open Data's own Yorkshire GTFS would work too.
- **Value for money** counts the commute to the nearest of the five centres, so towns such as Halifax aren't marked down for being far from Leeds.
- **Schools:** Ofsted lists West Yorkshire under "North East, Yorkshire and the Humber", so `ofstedRegions` is set in `city.mjs` (North West is also read for schools near Todmorden and Marsden).
- **OpenStreetMap:** the Geofabrik extracts for West Yorkshire, North Yorkshire and Greater Manchester, because several areas (Wetherby, Ilkley, Todmorden, Marsden) are near a county boundary.
- **House prices** read sales in West Yorkshire and the neighbouring counties, for the same reason.
- **Map points:** the five town and city centres, Saltaire, Roundhay and Sowerby Bridge are set from a postcode (see `area-list.json`). Ordnance Survey has no point for Saltaire, and its points for Roundhay and Sowerby Bridge are 1.4 km and 1.9 km from their centres.

To refresh: `house-prices.mjs`, `safety.mjs`, `rents.mjs` and `schools.mjs` with `--city=leeds`; then `cif-to-gtfs.mjs <unzipped rail timetable> <rail output folder> --city=leeds`; `commute.mjs <Yorkshire bus GTFS folder> <rail output folder> --city=leeds`; `osm-ratings.mjs <west-yorkshire> <north-yorkshire> <greater-manchester extract folders> --city=leeds`; `green-space-osm.mjs` with the same three folders and `--city=leeds` (green space works as for Manchester, counting unbuilt countryside); then `build-city.mjs --city=leeds` and `add-guide-extras.mjs --city=leeds`. Check that 15 December 2026 (`travelDate`) still has a normal number of bus trips in a newer timetable, or pick a new date.

### South Yorkshire (Sheffield)

Built the same way as Leeds, with `--city=sheffield`. Every figure is calculated. The area list is `scripts/data/sheffield/area-list.json`. The differences from Leeds:

- **Work locations:** Sheffield (Fargate), Doncaster (Market Place), Rotherham (All Saints Square) and Barnsley (the Town Hall). `commuteCityMinutes` is the Sheffield time.
- **Commute data:** the same Yorkshire TravelWhiz GTFS as Leeds (`uk-busmetro-Y.gtfs.zip`), which includes South Yorkshire buses and Supertram, plus the national rail timetable. Bawtry and Tickhill come out slow because their main buses into Doncaster are listed in the East Midlands file (`uk-busmetro-EM.gtfs.zip`), which was not used; adding it as a third folder to `commute.mjs` would fix them (see `TODO.md`).
- **Trams:** `hasTram: true` in `city.mjs`, so `tram` is true where a Supertram stop is within 1 km (`osm-ratings.mjs`, from OpenStreetMap `tram_stop`s).
- **Schools:** `ofstedRegions` adds East Midlands for schools near Dore, Totley and Bawtry.
- **OpenStreetMap:** the Geofabrik extracts for South Yorkshire, Derbyshire and West Yorkshire.
- **Map points:** the four centres, Kelham Island, Hillsborough and Woodseats are set from a postcode (Ordnance Survey has no settlement point for the last three).

To refresh: as for Leeds with `--city=sheffield`; `cif-to-gtfs.mjs` and `commute.mjs` use the same Yorkshire bus folder; `osm-ratings.mjs` and `green-space-osm.mjs` take the South Yorkshire, Derbyshire and West Yorkshire extract folders.

### Tyne and Wear (Newcastle)

Built the same way as Sheffield, with `--city=newcastle`. Every figure is calculated. The area list is `scripts/data/newcastle/area-list.json`: the five Tyne and Wear councils plus commuter towns in Northumberland and County Durham. The differences from Sheffield:

- **Work locations:** Newcastle (Grey's Monument), Sunderland (Keel Square) and Durham (Market Place). `commuteCityMinutes` is the Newcastle time.
- **Commute data:** the TravelWhiz North East GTFS (`uk-busmetro-NE.gtfs.zip`, same source and licence as Yorkshire), which includes the Tyne and Wear Metro and the Shields Ferry, plus the national rail timetable. The national rail timetable also lists Metro trains (operator code `TW`), so `excludeRailOperators: ["TW"]` in `city.mjs` makes `cif-to-gtfs.mjs` leave them out.
- **Train stations:** from the national rail timetable (`rail-stations.mjs`), as for Manchester, because OpenStreetMap tags Metro stations as railway stations. `build-city.mjs` uses `stations.json` for `train` when it exists.
- **Metro:** `tram` means a Metro station within 1 km, worked out by `metro-stops.mjs` from the Metro routes in the bus GTFS (written to `metro.json`, which `build-city.mjs` uses when it exists).
- **Coast:** `openCountryside: false`, as for Liverpool.
- **Schools:** Ofsted region "North East". **House prices:** Tyne and Wear, Northumberland and County Durham.
- **OpenStreetMap:** the Geofabrik extracts for Tyne and Wear, Northumberland and Durham (now at `download.geofabrik.de/europe/united-kingdom/england/<county>/<county>-latest-free.shp.zip`).
- **Map points:** the four centres, Ouseburn, Sandyford and South Gosforth are set from a postcode.

To refresh: `house-prices.mjs`, `safety.mjs`, `rents.mjs` and `schools.mjs` with `--city=newcastle`; `cif-to-gtfs.mjs <unzipped rail timetable> <rail output folder> --city=newcastle`; `rail-stations.mjs <rail output folder> --city=newcastle`; `commute.mjs <North East bus GTFS folder> <rail output folder> --city=newcastle`; `metro-stops.mjs <North East bus GTFS folder> --city=newcastle`; `osm-ratings.mjs` and `green-space-osm.mjs` with the three extract folders; then `build-city.mjs --city=newcastle` and `add-guide-extras.mjs --city=newcastle`.

## Adding a city

These are the steps that worked for Liverpool, Leeds and Sheffield. Each city takes a few sessions, mostly waiting for downloads and reviewing lists. Work on a branch, and commit after each step.

1. **Area list.** Write `scripts/data/<city>/area-list.json`: `[{ "area": "...", "borough": "..." }]`, about 50 to 70 areas covering every price range. For town and city centres, add a `postcode` at the spot that should count as the centre (with a `note`). Run `node scripts/data/check-area-list.mjs --city=<city>`. It finds each map point (Ordnance Survey Open Names via postcodes.io, inside the right borough only), lists places with the same name elsewhere, and writes `out/<city>/locations.json`. Get the list approved before going further.
2. **Settings.** Add the city to `SETTINGS` in `scripts/data/city.mjs`:
   - `priceCounties`: the county, plus neighbouring counties for areas near a boundary.
   - `cityCentre`.
   - `travelDate`: a normal weekday covered by the timetables.
   - `wikiCounties`: for finding Wikipedia photos.
   - `ofstedRegions`: if the city isn't in the North West.
   - `rightmoveOutcodes`: hand-set postcode districts, filled in later.
   - `commuteSource`, `commuteSourceShort` and `commuteModes`: wording for the data sources.
   - `workLocations`: if commuters go to several centres.
3. **Official data** (England-wide files, so one download serves every city): `house-prices.mjs` (run first: it builds the postcode cache the others use), `safety.mjs`, `rents.mjs` and `schools.mjs`, each with `--city=<city>`. Check the results for anything odd.
4. **Commute:** convert the national rail timetable with `cif-to-gtfs.mjs`, get the region's bus GTFS, check the travel date has a normal number of trips, then run `commute.mjs <bus folder> <rail folder> --city=<city>`.
5. **OpenStreetMap:** download the Geofabrik "free" shapefile extracts for the county and any neighbours, unzip each into its own folder, and run `osm-ratings.mjs` and `green-space-osm.mjs`. If the city is on the coast, set `openCountryside: false` for it in `city.mjs` (see Liverpool).
6. **Check the map points:** compare each point with OpenStreetMap's marker for the same place. A point far from where people would call the centre will skew the pub, café and station counts. Move such points to a postcode in `area-list.json` and re-run steps 1, 3, 4 and 5.
7. **Build the dataset:** run `node scripts/data/census.mjs <census folder> --city=<city>` (the unzipped 2021 Census tables ts003, ts007a, ts054, ts061 and ts066; England-wide, so one download serves every city) for the guides' "Who lives here". Then `node scripts/data/build-city.mjs --city=<city>` writes `src/data/<city>/areas.json`. Then run `node scripts/data/add-guide-extras.mjs --city=<city>`, which adds the area guides' home types and walking-distance counts (build-city rebuilds the file, so this step is always needed after it). Check the Rightmove postcode districts, especially for city centres.
8. **Photos:** follow "Area photos" below with `--city=<city>` (this works before `areas.json` exists). Tidy any odd photo descriptions in `areaPhotos.json`, but never remove a credit.
9. **Pages:**
   - Add the city to `src/cities.js`, with `homePhoto` for its home page card and `hasTram: false` if it has no trams.
   - Add it to `src/cityData.js` and `src/ssr-entry.jsx`.
   - Copy a city page to `<city>.html`, change its title, description, address and share image, and list its areas by borough in the fallback text.
   - Add `<city>.html` to `vite.config.js`.
   - Add a `/<city>` rewrite to `vercel.json`. Leave the headers alone unless a new outside service is added.
   - The home page card, header menu, area guides, "best areas" lists, comparison pages and sitemap all follow from `src/cities.js`.
   - If the city's name alone undersells the region in page titles, set `guideName` (Leeds uses "Leeds & West Yorkshire"). Lists use `centreLabel` for "near the city centre" and the first of `workLocations` for commute wording, so check both read well.
   - No area may be called the same as a list page or "compare" (for example an area named "Compare"): the build stops with an error if one would clash.
10. **Check:** run `npm run build`, then `npm run preview`. The build prints `wrote 5 lists and N comparison pages for <city>`. Check:
   - The new finder, several area guides, and a phone-sized window.
   - The five lists at `/<city>/best-areas-for-families`, `-for-young-professionals`, `-for-first-time-buyers`, `-for-downsizers` and `/<city>/cheapest-areas-near-the-city-centre`. Each should show 10 areas that look sensible for that household. The cheapest list only counts areas within 30 minutes of the centre, so it can be shorter.
   - Two or three comparison pages (linked from the bottom of each area guide).
   - That the other cities' results haven't changed.
   - Then update the expected numbers in `.claude/agents/release-checker.md` (area count, comparison page total and sitemap total), and run the release checker.
   - Push the branch, review the Vercel preview, then merge to `main`, and resubmit `sitemap.xml` in Google Search Console.

## Hosting

The site is hosted on Vercel and deploys automatically when changes are pushed to the `main` branch on GitHub.

## Notes

- The hand-set ratings and the neighbourhood differences in rent are indicative. House prices are recent sale prices, not valuations or asking prices.
- Any change to the scoring rules changes existing rankings. Read `SCORING.md` before changing them.

## Area photos

Each area guide shows one photo chosen by hand from Wikimedia Commons. To change them:

1. `node scripts/data/fetch-photos.mjs` finds up to four freely licensed photos per area and saves them to `scripts/data/out/photo-candidates.json`.
2. `npx vite scripts/data --port 4173`, then open `http://localhost:4173/photo-review.html` to pick one photo (or none) per area. Use "Download choices" and save the file as `scripts/data/out/photo-choices.json`.
3. `node scripts/data/apply-photos.mjs` downloads the chosen photos (960 pixels wide) to `public/images/areas/` and writes the credits to `src/data/manchester/areaPhotos.json`. It goes slowly and can be run again to resume if Wikimedia is busy.

For another city, add `--city=liverpool` (or `--city=leeds`) to both scripts and open `photo-review.html?city=liverpool`. The review page remembers each city's choices separately. Your browser saves "Download choices" to your Downloads folder, so move the file into `scripts/data/out/<city>/`. For a new city, `fetch-photos.mjs` works from the checked map points, so photos can be chosen before `areas.json` is built.

The scripts identify themselves to Wikimedia with the site's address, as Wikimedia asks of automated tools.
