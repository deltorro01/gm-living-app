// Green space around each area, from OpenStreetMap.
//
// Measures the share of land within RADIUS_M of each area's point that is
// either
//   - mapped as green: parks, playing fields, woods, fields, heath, meadows,
//     allotments, cemeteries, nature reserves and similar (the same kinds
//     osm-ratings.mjs counts), or
//   - open countryside: land with no mapped use and no building within
//     OPEN_M. Many fields and moors have never been drawn on OpenStreetMap,
//     so without this rural villages such as Wardle scored as low as town
//     centres.
// Water and land mapped as built-up (housing, shops, industry) don't count.
//
// RADIUS_M is 1.5 km so that large parks just outside a 1 km circle, such as
// Sale Water Park or Pennington Flash, are counted.
//
// The circle is sampled on a SAMPLE_M grid. Writes out/<city>/greenspace.json
// with a `score` (the share, %) and a `note` per area. For Manchester,
// apply.mjs turns the scores into 1-5 ratings with the same spread as before;
// for other cities, build-city.mjs does the same, matched to Manchester's spread.
//
// Usage: node scripts/data/green-space-osm.mjs <extract folder> [<extract folder> ...] [--city=leeds]
// (unzipped Geofabrik "free" shapefile extracts from download.geofabrik.de; pass
// neighbouring counties too for areas near a boundary)
// Map data © OpenStreetMap contributors, Open Database Licence.

import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { readShapefile } from "./shapefile.mjs";
import { toBNG } from "./geo.mjs";
import { CITY, args, OUT, readOut, SETTINGS_FOR_CITY } from "./city.mjs";

const RADIUS_M = 1500;
const SAMPLE_M = 60;
const OPEN_M = 75; // no building within this distance = open land
// Cities on the coast set openCountryside: false in city.mjs, because the sea is
// blank in the map data too and would be counted as open land.
const COUNT_OPEN = SETTINGS_FOR_CITY.openCountryside !== false;

const GREEN_LANDUSE = new Set(["grass", "forest", "scrub", "farmland", "park", "meadow", "heath", "recreation_ground", "allotments", "nature_reserve", "cemetery", "orchard", "vineyard"]);
const GREEN_POIS_A = new Set(["park", "pitch", "playground", "golf_course", "garden", "nature_reserve", "dog_park"]);
const GREEN_NATURAL = new Set(["beach", "heath", "scrub", "wood", "grassland", "wetland"]);
const BUILT_LANDUSE = new Set(["residential", "commercial", "industrial", "retail", "farmyard", "military", "quarry"]);

if (!args.length) throw new Error("Pass one or more unzipped Geofabrik extract folders");
const locations = await readOut("locations.json");

// Only features near the areas are kept (the circles plus a margin).
const points = locations.map((l) => toBNG(l.lat, l.lng));
const MARGIN = RADIUS_M + 500;
const extent = [
  Math.min(...points.map((p) => p.e)) - MARGIN,
  Math.min(...points.map((p) => p.n)) - MARGIN,
  Math.max(...points.map((p) => p.e)) + MARGIN,
  Math.max(...points.map((p) => p.n)) + MARGIN,
];
const nearAreas = (b) => b[2] >= extent[0] && b[0] <= extent[2] && b[3] >= extent[1] && b[1] <= extent[3];

const toMetres = (parts) => parts.map((ring) => ring.map(([lng, lat]) => { const p = toBNG(lat, lng); return [p.e, p.n]; }));
function boundingBox(rings) {
  let b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of rings[0]) b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
  return b;
}

// Polygons: { kind: green | water | built, rings (metres), box }.
// Features on a county boundary appear in two extracts: each is counted once.
const polygons = [];
const seen = new Set();
const add = (f, kind) => {
  if (seen.has(f.props.osm_id)) return;
  const rings = toMetres(f.parts);
  const box = boundingBox(rings);
  if (!nearAreas(box)) return;
  seen.add(f.props.osm_id);
  polygons.push({ kind, rings, box });
};
for (const dir of args) {
  for (const f of readShapefile(join(dir, "gis_osm_landuse_a_free_1"))) {
    if (GREEN_LANDUSE.has(f.props.fclass)) add(f, "green");
    else if (BUILT_LANDUSE.has(f.props.fclass)) add(f, "built");
  }
  for (const f of readShapefile(join(dir, "gis_osm_natural_a_free_1"))) if (GREEN_NATURAL.has(f.props.fclass)) add(f, "green");
  for (const f of readShapefile(join(dir, "gis_osm_pois_a_free_1"))) if (GREEN_POIS_A.has(f.props.fclass)) add(f, "green");
  for (const f of readShapefile(join(dir, "gis_osm_water_a_free_1"))) add(f, "water");
}

// Building centres in a 100 m grid, to tell open countryside from unmapped town.
const buildings = new Map();
const seenBuildings = new Set();
let buildingCount = 0;
const cell = (x, y) => `${Math.floor(x / 100)}:${Math.floor(y / 100)}`;
for (const dir of args) {
  for (const f of readShapefile(join(dir, "gis_osm_buildings_a_free_1"))) {
    if (seenBuildings.has(f.props.osm_id)) continue;
    seenBuildings.add(f.props.osm_id);
    const ring = f.parts[0];
    const lng = ring.reduce((s, p) => s + p[0], 0) / ring.length;
    const lat = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    const { e, n } = toBNG(lat, lng);
    if (e < extent[0] || e > extent[2] || n < extent[1] || n > extent[3]) continue;
    const key = cell(e, n);
    if (!buildings.has(key)) buildings.set(key, []);
    buildings.get(key).push([e, n]);
    buildingCount++;
  }
}
function nearBuilding(x, y) {
  const cx = Math.floor(x / 100), cy = Math.floor(y / 100);
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (const [bx, by] of buildings.get(`${cx + i}:${cy + j}`) ?? []) if (Math.hypot(bx - x, by - y) <= OPEN_M) return true;
  return false;
}
console.log(`loaded ${polygons.length} polygons and ${buildingCount} buildings`);

function insideRing(x, y, ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
// A polygon's first ring is its outline; any later rings are holes.
const inside = (p, x, y) => p.rings.reduce((hit, ring) => hit !== insideRing(x, y, ring), false);

const results = locations.map((loc) => {
  const { e, n } = toBNG(loc.lat, loc.lng);
  const near = polygons.filter((p) => p.box[2] >= e - RADIUS_M && p.box[0] <= e + RADIUS_M && p.box[3] >= n - RADIUS_M && p.box[1] <= n + RADIUS_M);
  let samples = 0, green = 0, open = 0;
  for (let dx = -RADIUS_M; dx <= RADIUS_M; dx += SAMPLE_M) {
    for (let dy = -RADIUS_M; dy <= RADIUS_M; dy += SAMPLE_M) {
      if (dx * dx + dy * dy > RADIUS_M * RADIUS_M) continue;
      samples++;
      const x = e + dx, y = n + dy;
      if (near.some((p) => p.kind === "green" && inside(p, x, y))) green++;
      else if (near.some((p) => p.kind !== "green" && inside(p, x, y))) continue; // water or built-up
      else if (COUNT_OPEN && !nearBuilding(x, y)) open++;
    }
  }
  const pct = (v) => Math.round((v / samples) * 1000) / 10;
  const score = pct(green + open);
  return {
    area: loc.area,
    score,
    greenShare: pct(green),
    openShare: pct(open),
    note: COUNT_OPEN
      ? `OpenStreetMap: ${score}% of land within ${RADIUS_M / 1000} km is green or open countryside (parks, playing fields, woods, fields, heath, and unbuilt land with no mapped use) (ranked against the other areas)`
      : `OpenStreetMap: ${score}% of land within ${RADIUS_M / 1000} km is green (parks, playing fields, woods, fields, heath, beaches) (ranked against the other areas)`,
  };
});

await writeFile(
  new URL("greenspace.json", OUT),
  JSON.stringify({ source: "OpenStreetMap (Geofabrik extracts), green-space-osm.mjs", radiusM: RADIUS_M, results }, null, 2) + "\n"
);
console.log(`written greenspace.json for ${CITY} (${results.length} areas)`);
