// Plain-English summaries for the area guide pages: what an area is good for,
// what's worth knowing, and how it compares with the city's other areas.
// Reads the area data only; nothing here affects match scores.

import { isInCentre } from "./commuteText.js";

// [field, said when the rating is high (4-5), said when it is low (1-2)]
// null means a low (or high) rating isn't worth mentioning.
const POINTS = [
  ["safety", "Safer than most areas", "Higher crime than most areas"],
  ["schools", "Well-rated schools nearby", "Schools rated below average"],
  ["greenSpace", "Lots of green space", "Little green space"],
  ["value", "Good value for money", "Pricey for what you get"],
  ["quietness", "Quiet streets", "Busy, with main roads nearby"],
  ["nightlife", "Lively nightlife", null],
  ["cafes", "Plenty of cafés", null],
  ["culture", "Museums, theatres and venues nearby", null],
  ["cycling", "Good for cycling", "Few cycle routes"],
];

// Strongest points first: 5s before 4s, then in the order above.
export function areaHighlights(area) {
  const pick = (test, index, max) =>
    POINTS.map((p, order) => ({ text: p[index], rating: area[p[0]], order }))
      .filter((p) => p.text && test(p.rating))
      .sort((a, b) => (index === 1 ? b.rating - a.rating : a.rating - b.rating) || a.order - b.order)
      .slice(0, max)
      .map((p) => p.text);
  return {
    goodFor: pick((r) => r >= 4, 1, 4),
    worthKnowing: pick((r) => r <= 2, 2, 3),
  };
}

function median(values) {
  const v = values.filter((x) => typeof x === "number").sort((a, b) => a - b);
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

// "12% below", "about the same as", "8% above"
function percentText(value, typical) {
  const diff = Math.round(((value - typical) / typical) * 100);
  if (Math.abs(diff) < 5) return "about the same as";
  return `${Math.abs(diff)}% ${diff < 0 ? "below" : "above"}`;
}

// Sentences comparing rent, price and commute with the middle ("typical")
// area of the city. `to` names where the commute goes (the city centre unless
// the city has several work locations).
export function areaComparisons(area, areas, city, to = city.centreLabel ?? "the city centre") {
  const where = city.regionInSentence ?? city.region;
  const out = [];
  const rent = percentText(area.averageRent, median(areas.map((a) => a.averageRent)));
  out.push(`Rent is ${rent} the typical area in ${where}.`);
  const price = percentText(area.averageHousePrice, median(areas.map((a) => a.averageHousePrice)));
  out.push(`Sale prices are ${price} the typical area.`);
  if (!isInCentre(area.commuteCityMinutes)) {
    const typical = median(areas.map((a) => a.commuteCityMinutes));
    const diff = Math.round(area.commuteCityMinutes - typical);
    if (Math.abs(diff) < 5) out.push(`The journey to ${to} takes about as long as from the typical area.`);
    else out.push(`The journey to ${to} is about ${Math.abs(diff)} minutes ${diff < 0 ? "quicker" : "longer"} than from the typical area.`);
  }
  return out;
}

// Character tags: a few words on what an area is like, worked out from figures
// the guide already shows (homes, nearby places, ratings and the 2021 Census).
// Thresholds were set from how the figures spread across all 206 areas, so
// each tag picks out the areas it describes rather than most of them.
// [tag, test(area, typicalPrice)]; at most MAX_TAGS per area, in this order.
const MAX_TAGS = 3;
const houseShare = (a) => (a.homeTypes ? a.homeTypes.semi.share + a.homeTypes.detached.share : 0);
const bars = (a) => a.nearby?.barsAndPubs ?? 0;
const cafes = (a) => a.nearby?.cafes ?? 0;
const TAGS = [
  ["Student area", (a) => a.census?.students >= 20],
  ["Lively and urban", (a) => bars(a) >= 25 && cafes(a) >= 15],
  ["Young professionals", (a) => a.census?.youngAdults >= 25 && a.census?.privateRented >= 25 && a.census?.students < 20],
  ["Cafés and bars on the doorstep", (a) => bars(a) >= 12 && cafes(a) >= 10 && !(bars(a) >= 25 && cafes(a) >= 15)],
  ["Leafy family suburb", (a) => a.census?.familiesWithKids >= 30 && houseShare(a) >= 50 && a.schools >= 3 && a.greenSpace >= 4],
  ["Family suburb", (a) => a.census?.familiesWithKids >= 30 && houseShare(a) >= 50 && a.schools >= 3 && a.greenSpace < 4],
  ["Village feel", (a) => bars(a) <= 5 && cafes(a) <= 2 && a.greenSpace >= 4],
  ["Quiet and settled", (a) => a.quietness >= 4 && a.census?.owned >= 75 && a.census?.over65 >= 22],
  ["Commuter town", (a) => a.train && a.commuteCityMinutes >= 35 && bars(a) < 25],
  ["Good value", (a, typicalPrice) => a.value === 5 && a.averageHousePrice <= typicalPrice * 0.85],
];

// areas: every area in the same city (for the typical price).
export function areaTags(area, areas) {
  const typicalPrice = median(areas.map((a) => a.averageHousePrice));
  return TAGS.filter(([, test]) => test(area, typicalPrice))
    .map(([tag]) => tag)
    .slice(0, MAX_TAGS);
}

// "Who lives here": 2021 Census shares for the area beside the typical area in
// the same city, and a one-line summary.
const CENSUS_FACTS = [
  ["youngAdults", "Aged 20 to 34"],
  ["over65", "Aged 65 and over"],
  ["familiesWithKids", "Households with children"],
  ["owned", "Own their home"],
  ["privateRented", "Rent privately"],
  ["socialRented", "Social housing"],
  ["students", "Full-time students"],
];
const TRAVEL_FACTS = [
  ["workFromHome", "Worked from home"],
  ["car", "Drove or got a lift"],
  ["publicTransport", "Bus, train or tram"],
  ["walkOrCycle", "Walked or cycled"],
];

export function whoLivesHere(area, areas) {
  const c = area.census;
  if (!c) return null;
  const typical = (key) => median(areas.map((a) => a.census?.[key]).filter((v) => typeof v === "number"));
  const facts = (list) => list.map(([key, label]) => ({ key, label, value: c[key], typical: typical(key) }));

  // Summary: who mostly lives here, and how people mostly live.
  let who = "a mixed-age area";
  if (c.students >= 20) who = "a student area";
  else if (c.youngAdults >= 25) who = "a young area";
  else if (c.familiesWithKids >= 30) who = "a family area";
  else if (c.over65 >= 22) who = "an older, settled area";
  const renting = c.privateRented + c.socialRented;
  let homes = "with a mix of owners and renters";
  if (c.owned >= 65) homes = "where most people own their home";
  else if (renting >= 55) homes = c.privateRented >= c.socialRented ? "where most people rent privately" : "where many people rent from the council or a housing association";
  const summary = `${area.area} is ${who} ${homes}.`;

  return { summary: summary.charAt(0).toUpperCase() + summary.slice(1), people: facts(CENSUS_FACTS), travel: facts(TRAVEL_FACTS) };
}
