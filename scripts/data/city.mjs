// Which city a data script works on, and that city's data settings.
//
//   node scripts/data/<script>.mjs [folder or file] --city=liverpool
//
// Without --city the scripts work on Manchester, exactly as before.
// Manchester's working files stay in scripts/data/out/; other cities use
// scripts/data/out/<city>/. The postcode cache is shared by all cities.

import { readFile } from "node:fs/promises";

const flag = process.argv.find((a) => a.startsWith("--city="));
export const CITY = flag ? flag.slice("--city=".length) : "manchester";

// Arguments that aren't --flags (e.g. the downloads folder), in order.
export const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));

export const OUT = new URL(CITY === "manchester" ? "./out/" : `./out/${CITY}/`, import.meta.url);
export const AREAS_FILE = new URL(`../../src/data/${CITY}/areas.json`, import.meta.url);
export const PHOTOS_FILE = new URL(`../../src/data/${CITY}/areaPhotos.json`, import.meta.url);

const SETTINGS = {
  manchester: {
    // Land Registry: sales in these counties, plus these districts (Whitworth is in Rossendale).
    priceCounties: ["GREATER MANCHESTER"],
    priceDistricts: ["ROSSENDALE"],
    // Commute destination.
    cityCentre: { lat: 53.4808, lng: -2.2384, name: "Piccadilly Gardens / Market Street" },
  },
  liverpool: {
    // The City Region (Merseyside + Halton), plus neighbouring counties so
    // areas near a boundary (e.g. Billinge, Heswall, Ainsdale) get nearby sales.
    priceCounties: ["MERSEYSIDE", "HALTON", "GREATER MANCHESTER", "LANCASHIRE", "CHESHIRE WEST AND CHESTER", "WARRINGTON"],
    priceDistricts: [],
    cityCentre: { lat: 53.4048, lng: -2.9847, name: "Church Street / Liverpool ONE" },
    // Tuesday 15 Dec 2026: first full week of the December 2026 rail timetable, and a
    // normal bus day (Bus Open Data has very few trips on 1 Dec, a data quirk).
    travelDate: "20261215",
    // Wikipedia article titles use the county, e.g. "Allerton, Merseyside"; Halton is in Cheshire.
    wikiCounties: ["Merseyside", "Cheshire"],
    // green-space-osm.mjs: don't count unbuilt land with no mapped use as open
    // countryside here. The sea and the Mersey estuary are blank in the map data
    // too, so it would count them as green (Birkenhead and the city centre).
    openCountryside: false,
    // Rightmove links search the area's main postcode district, worked out from
    // nearby postcodes; these are set by hand where the area's centre point sits
    // near a boundary and the nearest district isn't the one the area is known by.
    rightmoveOutcodes: { "Georgian Quarter": "L8", Kensington: "L7", Allerton: "L18", Aigburth: "L17", Bebington: "CH63", Crosby: "L23" },
  },
  leeds: {
    // West Yorkshire, plus neighbouring counties so areas near a boundary
    // (e.g. Wetherby, Boston Spa, Ilkley, Hemsworth, Todmorden, Marsden) get
    // nearby sales.
    priceCounties: ["WEST YORKSHIRE", "NORTH YORKSHIRE", "SOUTH YORKSHIRE", "GREATER MANCHESTER", "LANCASHIRE"],
    priceDistricts: [],
    // The main commute destination (the "Leeds city centre" work location).
    cityCentre: { lat: 53.7967, lng: -1.54286, name: "Briggate" },
    // Commute times are worked out to each of these (approved, see DECISIONS.md).
    // Each point is a postcode at the spot named, looked up on postcodes.io.
    workLocations: [
      { id: "leeds", name: "Leeds city centre", lat: 53.7967, lng: -1.54286, spot: "Briggate", postcode: "LS1 6HD" },
      { id: "bradford", name: "Bradford city centre", lat: 53.79233, lng: -1.7533, spot: "Centenary Square", postcode: "BD1 1HY" },
      { id: "wakefield", name: "Wakefield city centre", lat: 53.68318, lng: -1.49839, spot: "the Bull Ring", postcode: "WF1 1HB" },
      { id: "huddersfield", name: "Huddersfield town centre", lat: 53.64842, lng: -1.78445, spot: "St George's Square", postcode: "HD1 1JB" },
      { id: "halifax", name: "Halifax town centre", lat: 53.72207, lng: -1.85636, spot: "the Piece Hall", postcode: "HX1 1RE" },
    ],
    // Tuesday 15 Dec 2026, as for Liverpool: first full week of the December
    // 2026 rail timetable. Check the Yorkshire bus timetable has a normal
    // number of trips on this day before relying on it (step 4).
    travelDate: "20261215",
    // Buses: the Yorkshire "Bus, Metro & Tram" GTFS from TravelWhiz
    // (github.com/travelwhiz-ltd/GB-Bus-Train-Metro-GTFS), built from Bus Open
    // Data and Traveline TNDS; used while the Bus Open Data site was down. The
    // repository says CC BY 4.0 in its README (LICENSE file: CC0), so credit it.
    // Trains: national rail timetable via cif-to-gtfs.mjs.
    commuteSource:
      "TravelWhiz GB Bus/Metro GTFS for Yorkshire (from Bus Open Data and Traveline TNDS; CC BY 4.0) and the national rail timetable (Rail Delivery Group)",
    // Wording for each area's data sources (build-city.mjs).
    commuteSourceShort: "Bus Open Data and Traveline timetables (via TravelWhiz) and national rail timetables",
    commuteModes: "bus or train",
    wikiCounties: ["West Yorkshire"],
    // Ofsted lists West Yorkshire under "North East, Yorkshire and the Humber".
    // North West is included for schools just over the border from Todmorden and Marsden.
    ofstedRegions: ["Yorkshire and the Humber", "North West"],
    // Hand-set Rightmove postcode districts, added at step 7 where needed.
    rightmoveOutcodes: { "Leeds City Centre": "LS1" }, // nearby sales are mostly LS10 (South Bank); Briggate is LS1
  },
  sheffield: {
    // Derbyshire and Nottinghamshire for sales near Dore, Totley and Bawtry;
    // West Yorkshire for the north of Barnsley borough.
    priceCounties: ["SOUTH YORKSHIRE", "DERBYSHIRE", "NOTTINGHAMSHIRE", "WEST YORKSHIRE"],
    priceDistricts: [],
    cityCentre: { lat: 53.38115, lng: -1.46895, name: "Fargate" },
    workLocations: [
      { id: "sheffield", name: "Sheffield city centre", lat: 53.38115, lng: -1.46895, spot: "Fargate", postcode: "S1 2PA" },
      { id: "doncaster", name: "Doncaster city centre", lat: 53.5225, lng: -1.133, spot: "Market Place", postcode: "DN1 1DN" },
      { id: "rotherham", name: "Rotherham town centre", lat: 53.431, lng: -1.3568, spot: "All Saints Square", postcode: "S60 1PD" },
      { id: "barnsley", name: "Barnsley town centre", lat: 53.553, lng: -1.48, spot: "the Town Hall", postcode: "S70 1SZ" },
    ],
    // As for Leeds. The same Yorkshire timetable includes South Yorkshire's
    // buses and Supertram (route type 0), and runs to May 2027.
    travelDate: "20261215",
    commuteSource:
      "TravelWhiz GB Bus/Metro GTFS for Yorkshire (from Bus Open Data and Traveline TNDS; CC BY 4.0) and the national rail timetable (Rail Delivery Group)",
    commuteSourceShort: "Bus Open Data and Traveline timetables (via TravelWhiz) and national rail timetables",
    commuteModes: "bus, tram or train",
    hasTram: true, // Supertram: `tram` is a tram stop within 1 km (osm-ratings.mjs)
    wikiCounties: ["South Yorkshire"],
    // East Midlands for schools just over the border from Dore, Totley and Bawtry.
    ofstedRegions: ["Yorkshire and the Humber", "East Midlands"],
    rightmoveOutcodes: {},
  },
  newcastle: {
    // Tyne and Wear plus the commuter towns in Northumberland and County
    // Durham (see NEWCASTLE-PLAN.md). Check these names against the Land
    // Registry file's county column at step 3.
    priceCounties: ["TYNE AND WEAR", "NORTHUMBERLAND", "COUNTY DURHAM"],
    priceDistricts: [],
    cityCentre: { lat: 54.97421, lng: -1.61338, name: "Grey's Monument" },
    workLocations: [
      { id: "newcastle", name: "Newcastle city centre", lat: 54.97421, lng: -1.61338, spot: "Grey's Monument", postcode: "NE1 7AL" },
      { id: "sunderland", name: "Sunderland city centre", lat: 54.90605, lng: -1.38635, spot: "Keel Square", postcode: "SR1 3EB" },
      { id: "durham", name: "Durham city centre", lat: 54.77674, lng: -1.57565, spot: "Market Place", postcode: "DH1 3NG" },
    ],
    // Tuesday 15 Dec 2026, as for the other cities. Checked: the North East
    // file has a normal number of trips that day (about 20,300, of which 433
    // are Metro), the same as later weekdays in January.
    travelDate: "20261215",
    // The TravelWhiz North East file includes the Tyne and Wear Metro (Nexus,
    // route type 1) and the Shields Ferry, so no separate Nexus data is needed.
    commuteSource:
      "TravelWhiz GB Bus/Metro GTFS for the North East (from Bus Open Data and Traveline TNDS, including the Tyne and Wear Metro and Shields Ferry; CC BY 4.0) and the national rail timetable (Rail Delivery Group)",
    commuteSourceShort: "Bus Open Data and Traveline timetables (via TravelWhiz) and national rail timetables",
    commuteModes: "bus, Metro or train",
    // The national rail timetable also lists Metro trains (operator "TW"). Leave
    // them out so Metro stops don't count as train stations (cif-to-gtfs.mjs).
    excludeRailOperators: ["TW"],
    hasTram: true, // Tyne and Wear Metro: shown as "Metro station" (see NEWCASTLE-PLAN.md)
    // The North Sea and the Tyne are blank in the map data, as at Liverpool.
    openCountryside: false,
    wikiCounties: ["Tyne and Wear", "Northumberland", "County Durham"],
    // Check the exact wording in the Ofsted CSV's region column at step 3.
    ofstedRegions: ["North East"],
    rightmoveOutcodes: {},
  },
};

export const SETTINGS_FOR_CITY = SETTINGS[CITY];
if (!SETTINGS_FOR_CITY) throw new Error(`No data settings for city "${CITY}" in scripts/data/city.mjs`);

// Read a JSON working file from this city's out folder (optionalOut returns null if missing).
export async function readOut(name) {
  return JSON.parse(await readFile(new URL(name, OUT), "utf8"));
}
export async function optionalOut(name) {
  try {
    return await readOut(name);
  } catch {
    return null;
  }
}
