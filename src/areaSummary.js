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
