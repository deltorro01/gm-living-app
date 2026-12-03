// "Who lives here" for each area, from the 2021 Census.
//
// Neighbourhoods (LSOAs, about 1,500 residents each) are found from the
// postcodes within RADIUS_KM of each area's point, the same way as safety.mjs,
// and their Census counts are added together. Figures are percentages:
//
//   youngAdults       aged 20-34, of everyone
//   children          aged 0-14, of everyone
//   over65            aged 65 and over, of everyone
//   familiesWithKids  households with dependent children, of all households
//   livingAlone       one-person households, of all households
//   owned             owned outright, with a mortgage or shared ownership, of households
//   privateRented     rented from a private landlord, of households
//   socialRented      rented from a council or housing association, of households
//   students          full-time students, of residents aged 16+
//   retired           retired, of residents aged 16+
//   workFromHome      worked mainly at or from home, of people in work
//   publicTransport   tram, train or bus to work, of people in work
//   car               drove or was driven to work, of people in work
//   walkOrCycle       walked or cycled to work, of people in work
//
// The Census was taken on 21 March 2021, during a lockdown, so working from
// home was much higher than usual and travel to work lower.
//
// Source: Office for National Statistics, Census 2021 tables TS007A (age),
// TS003 (household composition), TS054 (tenure), TS061 (travel to work) and
// TS066 (economic activity), LSOA level, from the Nomis bulk downloads
// (nomisweb.co.uk/sources/census_2021_bulk). Open Government Licence v3.0.
//
// Usage: node scripts/data/census.mjs <folder with the unzipped tables> [--city=leeds]
// (each table unzipped into its own subfolder: ts007a, ts003, ts054, ts061, ts066)
// Writes scripts/data/out/<city>/census.json

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { distanceKm } from "./geo.mjs";
import { CITY, args, OUT, readOut } from "./city.mjs";

const RADIUS_KM = 1.5;

const dir = args[0];
if (!dir) throw new Error("Pass the folder holding the unzipped Census tables");
const locations = await readOut("locations.json");
const postcodes = JSON.parse(await readFile(new URL("./out/postcodes-cache.json", import.meta.url)));

// A small CSV reader: quoted cells may contain commas and line breaks.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") row.push(cell), (cell = "");
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) row.push(cell), rows.push(row);
  return rows;
}

// Read one table: { [LSOA code]: { [column name]: number } }, with column names
// tidied (line breaks and "; measures: Value" removed).
async function table(name) {
  const [header, ...rows] = parseCsv(await readFile(join(dir, name, `census2021-${name}-lsoa.csv`), "utf8"));
  const cols = header.map((h) => h.replace(/\s+/g, " ").replace(/; measures: Value$/, "").trim());
  const iCode = cols.indexOf("geography code");
  const out = {};
  for (const r of rows) {
    if (r.length < cols.length) continue;
    out[r[iCode]] = Object.fromEntries(cols.map((c, i) => [c, Number(r[i])]));
  }
  return { cols, rows: out };
}

// Sum the columns whose name matches `test` (exact name or a function).
function pick(t, test) {
  const names = t.cols.filter((c) => (typeof test === "function" ? test(c) : c === test));
  if (!names.length) throw new Error(`no column matches ${test}`);
  return (row) => names.reduce((s, n) => s + (row[n] ?? 0), 0);
}

const age = await table("ts007a");
const households = await table("ts003");
const tenure = await table("ts054");
const travel = await table("ts061");
const activity = await table("ts066");

const A = (band) => `Age: Aged ${band}`;
const measures = {
  people: [age, pick(age, "Age: Total")],
  youngAdults: [age, pick(age, (c) => [A("20 to 24 years"), A("25 to 29 years"), A("30 to 34 years")].includes(c))],
  children: [age, pick(age, (c) => [A("4 years and under"), A("5 to 9 years"), A("10 to 14 years")].includes(c))],
  over65: [age, pick(age, (c) => [A("65 to 69 years"), A("70 to 74 years"), A("75 to 79 years"), A("80 to 84 years"), A("85 years and over")].includes(c))],
  households: [households, pick(households, "Household composition: Total")],
  familiesWithKids: [households, pick(households, (c) => /dependent children$/i.test(c) && !/non-dependent/.test(c) && !/No children/.test(c))],
  livingAlone: [households, pick(households, "Household composition: One person household")],
  tenureTotal: [tenure, pick(tenure, "Tenure of household: Total: All households")],
  owned: [tenure, pick(tenure, (c) => c === "Tenure of household: Owned" || c === "Tenure of household: Shared ownership")],
  privateRented: [tenure, pick(tenure, "Tenure of household: Private rented")],
  socialRented: [tenure, pick(tenure, "Tenure of household: Social rented")],
  workers: [travel, pick(travel, (c) => c.startsWith("Method of travel to workplace: Total"))],
  workFromHome: [travel, pick(travel, "Method of travel to workplace: Work mainly at or from home")],
  publicTransport: [travel, pick(travel, (c) => /Underground|Train$|Bus/.test(c))],
  car: [travel, pick(travel, (c) => /Driving a car or van|Passenger in a car or van/.test(c))],
  walkOrCycle: [travel, pick(travel, (c) => /Bicycle|On foot/.test(c))],
  over16: [activity, pick(activity, "Economic activity status: Total: All usual residents aged 16 years and over")],
  students: [activity, pick(activity, (c) => c === "Economic activity status: Economically active and a full-time student" || c === "Economic activity status: Economically inactive: Student")],
  retired: [activity, pick(activity, "Economic activity status: Economically inactive: Retired")],
};
// Which total each share is out of.
const OUT_OF = {
  youngAdults: "people", children: "people", over65: "people",
  familiesWithKids: "households", livingAlone: "households",
  owned: "tenureTotal", privateRented: "tenureTotal", socialRented: "tenureTotal",
  workFromHome: "workers", publicTransport: "workers", car: "workers", walkOrCycle: "workers",
  students: "over16", retired: "over16",
};

const placed = Object.values(postcodes).filter(Boolean);
const results = locations.map((loc) => {
  const codes = [...new Set(placed.filter((p) => p.lsoa && distanceKm(loc, p) <= RADIUS_KM).map((p) => p.lsoa))].filter((c) => age.rows[c]);
  if (!codes.length) throw new Error(`No Census neighbourhoods near ${loc.area}`);
  const sums = Object.fromEntries(Object.entries(measures).map(([k, [t, f]]) => [k, codes.reduce((s, c) => s + f(t.rows[c] ?? {}), 0)]));
  const shares = Object.fromEntries(Object.entries(OUT_OF).map(([k, total]) => [k, Math.round((sums[k] / sums[total]) * 1000) / 10]));
  return { area: loc.area, neighbourhoods: codes.length, population: sums.people, ...shares };
});

await writeFile(
  new URL("census.json", OUT),
  JSON.stringify({ source: "ONS Census 2021 (TS007A, TS003, TS054, TS061, TS066), LSOAs within 1.5 km", radiusKm: RADIUS_KM, results }, null, 2) + "\n"
);
console.log(`written census.json for ${CITY} (${results.length} areas)`);
