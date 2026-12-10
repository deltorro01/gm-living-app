// Which areas have a Metro (or tram) stop within 1 km, from a bus GTFS
// timetable rather than OpenStreetMap.
//
// Used for Newcastle: OpenStreetMap tags Tyne and Wear Metro stations as
// railway stations, not tram stops, so osm-ratings.mjs would count them as
// train stations and find no "tram" stops. Here a stop counts if a timetabled
// trip on a tram or metro route (GTFS route_type 0 or 1) calls there.
//
// Writes scripts/data/out/<city>/metro.json:
//   { results: [{ area, tram: true/false, tramStopNames: [nearest first] }] }
// build-city.mjs uses it for the `tram` field when it exists.
//
// Usage: node scripts/data/metro-stops.mjs <bus GTFS folder> --city=newcastle

import { createReadStream } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { join } from "node:path";
import { distanceKm } from "./geo.mjs";
import { CITY, args, OUT, readOut } from "./city.mjs";

const RADIUS_KM = 1.0; // as for trams (osm-ratings.mjs)
const METRO_TYPES = new Set(["0", "1"]);

const dir = args[0];
if (!dir) throw new Error("Pass the unzipped bus GTFS folder");
const locations = await readOut("locations.json");

// Split one CSV line, allowing quoted fields with commas in them.
function splitCsv(line) {
  const out = [];
  let field = "", quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') (field += '"', i++);
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") (out.push(field), (field = ""));
    else field += ch;
  }
  out.push(field);
  return out;
}

async function* rows(name) {
  let header = null;
  for await (const line of createInterface({ input: createReadStream(join(dir, name)), crlfDelay: Infinity })) {
    if (!line) continue;
    const f = splitCsv(line);
    if (!header) header = f;
    else yield Object.fromEntries(header.map((h, i) => [h, f[i]]));
  }
}

const metroRoutes = new Set();
for await (const r of rows("routes.txt")) if (METRO_TYPES.has(r.route_type)) metroRoutes.add(r.route_id);

const metroTrips = new Set();
for await (const t of rows("trips.txt")) if (metroRoutes.has(t.route_id)) metroTrips.add(t.trip_id);

const served = new Set();
for await (const st of rows("stop_times.txt")) if (metroTrips.has(st.trip_id)) served.add(st.stop_id);

const stops = [];
for await (const s of rows("stops.txt")) {
  if (served.has(s.stop_id)) stops.push({ name: s.stop_name.replace(/\s*\(?Tyne and Wear Metro Station\)?$/i, "").trim(), lat: Number(s.stop_lat), lng: Number(s.stop_lon) });
}
console.log(`${metroRoutes.size} metro/tram routes, ${metroTrips.size} trips, ${stops.length} stops served`);

const results = locations.map((loc) => {
  const nearest = new Map(); // name -> km (a station can have several platforms)
  for (const s of stops) {
    const km = distanceKm(loc, s);
    if (km <= RADIUS_KM && !(nearest.get(s.name) <= km)) nearest.set(s.name, km);
  }
  const near = [...nearest].sort((a, b) => a[1] - b[1]);
  return { area: loc.area, tram: near.length > 0, tramStopNames: near.map(([name]) => name) };
});

await writeFile(
  new URL("metro.json", OUT),
  JSON.stringify({ source: "Bus GTFS timetable (metro and tram routes)", radiusKm: RADIUS_KM, results }, null, 2) + "\n"
);
console.log(`${results.filter((r) => r.tram).length} of ${results.length} areas have a stop within ${RADIUS_KM} km; written metro.json for ${CITY}`);
