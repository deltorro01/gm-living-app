// Add the extra details shown on the area guide pages to a city's areas.json.
// Only two fields are added or replaced, and everything else is left as it is.
// Neither is used for scoring.
//
//   homeTypes  share of sales (%) and median sale price for each type of home,
//              from house-prices.json (same sales and 12 months as
//              averageHousePrice). price is null where there were fewer than
//              5 sales of that type.
//   nearby     counts within 1 km and train stations within about a mile, from
//              osm-ratings.json (OpenStreetMap). Station names are only kept
//              where the area's own `train` field is true, so the guide never
//              lists stations for an area marked as having none. Names come
//              from stations.json (national rail timetable) if it exists.
//   census     "who lives here" shares (%) from census.json (census.mjs), when
//              it has been run for the city: age mix, households, tenure,
//              students, retired and travel to work (2021 Census).
//
// Usage: node scripts/data/add-guide-extras.mjs --city=liverpool
// Run house-prices.mjs and osm-ratings.mjs for the city first.

import { readFile, writeFile } from "node:fs/promises";
import { CITY, AREAS_FILE, readOut, optionalOut } from "./city.mjs";

const text = await readFile(AREAS_FILE, "utf8");
const areas = JSON.parse(text);
const byArea = (file) => Object.fromEntries(file.results.map((r) => [r.area, r]));
const prices = byArea(await readOut("house-prices.json"));
const osmFile = await readOut("osm-ratings.json");
const osm = byArea(osmFile);
// Station names from the national rail timetable (rail-stations.mjs) when it
// has been run for this city; otherwise OpenStreetMap's stations.
const stationsFile = await optionalOut("stations.json");
const railStations = stationsFile && byArea(stationsFile);
const censusFile = await optionalOut("census.json");
const census = censusFile && byArea(censusFile);

const TYPES = [
  ["flat", "F"],
  ["terraced", "T"],
  ["semi", "S"],
  ["detached", "D"],
];

const missing = areas.filter((a) => !prices[a.area] || !osm[a.area]).map((a) => a.area);
if (missing.length) throw new Error(`No house price or OpenStreetMap figures for: ${missing.join(", ")}`);

const updated = areas.map((a) => {
  const p = prices[a.area];
  const o = osm[a.area];
  const homeTypes = Object.fromEntries(
    TYPES.map(([name, code]) => [name, { share: p.typeShare[name], price: p.typeMedian?.[code] ?? null }])
  );
  const nearby = {
    radiusKm: osmFile.radiusM / 1000,
    barsAndPubs: o.nightlife,
    cafes: o.cafes,
    culturalVenues: o.culture,
    stations: a.train ? (railStations ? railStations[a.area].stationNames : o.stationNames) : [],
  };
  let people = null;
  if (census) {
    if (!census[a.area]) throw new Error(`No Census figures for ${a.area}`);
    const { area, neighbourhoods, population, ...shares } = census[a.area];
    people = shares;
  }
  // Keep the existing key order; put the new fields just before the map point.
  const out = {};
  for (const [key, value] of Object.entries(a)) {
    if (key === "homeTypes" || key === "nearby" || key === "census") continue;
    if (key === "lat") Object.assign(out, { homeTypes, nearby }, people ? { census: people } : {});
    out[key] = value;
  }
  return out;
});

// Same style as before: 2-space JSON, Windows line endings, no final newline.
const eol = text.includes("\r\n") ? "\r\n" : "\n";
await writeFile(AREAS_FILE, JSON.stringify(updated, null, 2).replace(/\n/g, eol) + (text.endsWith("\n") ? eol : ""));
console.log(`added homeTypes and nearby to ${updated.length} areas in src/data/${CITY}/areas.json`);
