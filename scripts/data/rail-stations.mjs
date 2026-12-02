// Which areas have a train station within about a mile, from the national
// rail timetable.
//
// Uses the timetable converted by cif-to-gtfs.mjs (its stops.txt and
// stop_times.txt), so only stations with scheduled national rail services
// count: heritage lines (such as the East Lancashire Railway at Ramsbottom and
// Heywood) and tram stops don't.
//
// Writes scripts/data/out/<city>/stations.json:
//   { results: [{ area, station: true/false, stationNames: [nearest first] }] }
// apply.mjs uses it for Manchester's `train` field, and add-guide-extras.mjs
// for the station names on the area guides.
//
// Usage: node scripts/data/rail-stations.mjs <rail GTFS folder> [--city=manchester]

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { distanceKm } from "./geo.mjs";
import { CITY, args, OUT, readOut } from "./city.mjs";

const STATION_RADIUS_KM = 1.6; // about a mile, as for Liverpool and Leeds

const dir = args[0];
if (!dir) throw new Error("Pass the rail GTFS folder made by cif-to-gtfs.mjs");
const locations = await readOut("locations.json");

// Stations that appear in the timetable's stop times (i.e. have trains).
const served = new Set();
const stopTimes = (await readFile(join(dir, "stop_times.txt"), "utf8")).split(/\r?\n/);
const stopColumn = stopTimes[0].split(",").indexOf("stop_id");
for (const line of stopTimes.slice(1)) {
  const id = line.split(",")[stopColumn];
  if (id) served.add(id);
}

const titleCase = (s) => s.toLowerCase().replace(/(^|[\s(-])\w/g, (c) => c.toUpperCase());
const stations = (await readFile(join(dir, "stops.txt"), "utf8"))
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.match(/^([^,]+),"([^"]+)",([-\d.]+),([-\d.]+)/))
  .filter((m) => m && served.has(m[1]))
  .map((m) => ({ name: titleCase(m[2]), lat: Number(m[3]), lng: Number(m[4]) }));

const results = locations.map((loc) => {
  const near = stations
    .map((s) => ({ name: s.name, km: distanceKm(loc, s) }))
    .filter((s) => s.km <= STATION_RADIUS_KM)
    .sort((a, b) => a.km - b.km);
  return { area: loc.area, station: near.length > 0, stationNames: near.map((s) => s.name), nearestKm: near[0] ? Math.round(near[0].km * 10) / 10 : null };
});

await writeFile(
  new URL("stations.json", OUT),
  JSON.stringify({ source: "National rail timetable (Rail Delivery Group), via cif-to-gtfs.mjs", radiusKm: STATION_RADIUS_KM, results }, null, 2) + "\n"
);
console.log(`${results.filter((r) => r.station).length} of ${results.length} areas have a station within ${STATION_RADIUS_KM} km; written stations.json for ${CITY}`);
