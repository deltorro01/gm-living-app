// The list the header search looks through: every city, borough and area,
// with the page each one opens. scripts/prerender.mjs writes it to
// dist/search-index.json; public/search.js downloads it when someone first
// clicks into the search box.

import { areaPath } from "./slug.js";

// cityData: { [cityId]: { areas } }, cities: the CITIES object.
export function buildSearchIndex(CITIES, cityData) {
  const items = [];
  for (const city of Object.values(CITIES)) {
    const areas = cityData[city.id].areas;
    items.push({ name: city.region, detail: `City region · ${areas.length} areas`, kind: "City", url: city.path });
    if (city.name !== city.region) items.push({ name: city.name, detail: `City · ${city.region}`, kind: "City", url: city.path });
    for (const borough of [...new Set(areas.map((a) => a.borough))].sort()) {
      items.push({
        name: borough,
        detail: `Borough in ${city.region}`,
        kind: "Borough",
        url: `${city.path}?borough=${encodeURIComponent(borough)}`,
      });
    }
    for (const a of areas) {
      items.push({ name: a.area, detail: `${a.borough} · ${city.region}`, kind: "Area", url: areaPath(a.area, city) });
    }
  }
  return items;
}
