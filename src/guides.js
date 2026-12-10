// "Best areas for…" lists and side-by-side comparisons of neighbouring areas.
// Each becomes a static page at build time (scripts/prerender.mjs). The lists
// rank areas with the finder's own scoring (scoring.js), so a list never
// disagrees with the finder given the same settings.

import { rankAreas } from "./scoring.js";
import { DEFAULTS } from "./urlState.js";
import { areaSlug } from "./slug.js";

const LIST_SIZE = 10;
const NEAR_CENTRE_MINUTES = 30;
// How many nearest neighbours each area is compared with (each pair once).
const COMPARE_NEIGHBOURS = 2;

// The name used in page titles, e.g. "Best Areas to Live in Leeds & West Yorkshire".
export const guideName = (city) => city.guideName ?? city.name;
export const regionText = (city) => city.regionInSentence ?? city.region;

// Each life-stage list uses the finder's defaults plus these settings. The
// page says which settings were used and links to the finder with them.
export const BEST_LISTS = [
  {
    id: "families",
    slug: "best-areas-for-families",
    who: "families",
    whoTitle: "Families",
    settings: { lifeStage: "family", budgetType: "buy", buyBudget: 325000 },
  },
  {
    id: "young-professionals",
    slug: "best-areas-for-young-professionals",
    who: "young professionals",
    whoTitle: "Young Professionals",
    settings: { lifeStage: "young-professional", budgetType: "rent", monthlyBudget: 1300 },
  },
  {
    id: "first-time-buyers",
    slug: "best-areas-for-first-time-buyers",
    who: "first-time buyers",
    whoTitle: "First-Time Buyers",
    settings: { lifeStage: "first-time-buyer", budgetType: "buy", buyBudget: 250000 },
  },
  {
    id: "downsizers",
    slug: "best-areas-for-downsizers",
    who: "downsizers",
    whoTitle: "Downsizers",
    settings: { lifeStage: "downsizer", budgetType: "buy", buyBudget: 325000 },
  },
];

export const CHEAPEST_LIST = {
  id: "cheapest-near-centre",
  slug: "cheapest-areas-near-the-city-centre",
  minutes: NEAR_CENTRE_MINUTES,
};

export const ALL_LIST_SLUGS = [...BEST_LISTS.map((l) => l.slug), CHEAPEST_LIST.slug];

export const listPath = (list, city) => `${city.path}/${list.slug}`;

// The page heading (and link text) for a list.
export function listHeading(list, city) {
  return list === CHEAPEST_LIST
    ? `Cheapest areas to rent within ${list.minutes} minutes of ${city.centreLabel}`
    : `Best areas to live in ${city.region} for ${list.who}`;
}

// A list's own settings in one city: the list's settings plus any the city
// changes (`listSettings` in src/cities.js, e.g. a higher rent budget where
// rents are higher).
const ownSettings = (list, city) => ({ ...list.settings, ...city?.listSettings?.[list.id] });

// Finder settings for a list (DEFAULTS plus the list's own, for this city).
export const listSettings = (list, city) => ({ ...DEFAULTS, ...ownSettings(list, city) });

// How the page describes a list's budget, e.g. "renting with a budget of £1,300 a month".
export function listBudgetText(list, city) {
  const s = listSettings(list, city);
  const money = (n) => `£${n.toLocaleString("en-GB")}`;
  return s.budgetType === "rent"
    ? `renting with a budget of ${money(s.monthlyBudget)} a month`
    : `buying with a budget of ${money(s.buyBudget)}`;
}

// The finder with a list's settings, e.g. /manchester?life=family&budget=buy
export function finderLinkFor(list, city) {
  const keys = { lifeStage: "life", budgetType: "budget", monthlyBudget: "rent", buyBudget: "price" };
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(ownSettings(list, city))) {
    if (value !== DEFAULTS[name]) params.set(keys[name], String(value));
  }
  const query = params.toString();
  return `${city.path}${query ? `?${query}` : ""}`;
}

// Top areas for a life-stage list, best first, with the finder's `match`.
export function bestAreas(list, city, areas) {
  return rankAreas(areas, city, listSettings(list, city)).slice(0, LIST_SIZE);
}

// Areas with a commute of 30 minutes or less, cheapest rent first.
export function cheapestNearCentre(city, areas) {
  return areas
    .filter((a) => a.commuteCityMinutes <= NEAR_CENTRE_MINUTES)
    .sort((a, b) => a.averageRent - b.averageRent || a.commuteCityMinutes - b.commuteCityMinutes)
    .slice(0, LIST_SIZE);
}

// Where an area sits in every list it makes: [{ list, title, path, position }]
export function listPlaces(area, city, areas) {
  const out = [];
  for (const list of BEST_LISTS) {
    const position = bestAreas(list, city, areas).findIndex((a) => a.area === area.area);
    if (position >= 0) out.push({ path: listPath(list, city), text: `Best areas for ${list.who}`, position: position + 1 });
  }
  const cheap = cheapestNearCentre(city, areas).findIndex((a) => a.area === area.area);
  if (cheap >= 0) out.push({ path: listPath(CHEAPEST_LIST, city), text: `Cheapest areas within ${NEAR_CENTRE_MINUTES} minutes of ${city.centreLabel}`, position: cheap + 1 });
  return out;
}

// Where each area ranks for every life-stage list (all areas, not just the top 10).
export function lifeStageRanks(city, areas) {
  return BEST_LISTS.map((list) => {
    const ranked = rankAreas(areas, city, listSettings(list, city));
    return { list, rank: new Map(ranked.map((a, i) => [a.area, i + 1])) };
  });
}

export function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// Each area with its nearest neighbours in the same city, each pair once,
// in alphabetical order: [[areaA, areaB], ...]
export function comparePairs(areas) {
  const seen = new Map();
  for (const a of areas) {
    const nearest = areas
      .filter((b) => b !== a)
      .map((b) => [b, distanceKm(a, b)])
      .sort((x, y) => x[1] - y[1])
      .slice(0, COMPARE_NEIGHBOURS);
    for (const [b] of nearest) {
      const pair = [a, b].sort((x, y) => areaSlug(x.area).localeCompare(areaSlug(y.area)));
      seen.set(pair.map((p) => p.area).join("|"), pair);
    }
  }
  return [...seen.values()];
}

export const comparePath = (a, b, city) => {
  const [x, y] = [a, b].sort((p, q) => areaSlug(p.area).localeCompare(areaSlug(q.area)));
  return `${city.path}/compare/${areaSlug(x.area)}-vs-${areaSlug(y.area)}`;
};

// The comparison pages an area appears in: [{ other, path }]
export function comparisonsFor(area, areas, city, pairs = comparePairs(areas)) {
  return pairs
    .filter(([a, b]) => a.area === area.area || b.area === area.area)
    .map(([a, b]) => {
      const other = a.area === area.area ? b : a;
      return { other, path: comparePath(area, other, city) };
    })
    .sort((p, q) => distanceKm(area, p.other) - distanceKm(area, q.other));
}
