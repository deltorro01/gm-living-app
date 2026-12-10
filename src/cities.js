// Settings for each city the site covers. Everything city-specific that the
// pages, map and build script need lives here, so a new city is mostly a new
// entry plus its data folder (src/data/<id>/).

export const CITIES = {
  manchester: {
    id: "manchester",
    name: "Manchester",
    region: "Greater Manchester",
    path: "/manchester", // finder page; area guides are at /manchester/<area>
    pageFile: "manchester.html", // source page for the finder (and area guide template)
    centreLabel: "Manchester city centre",
    centrePoint: "Piccadilly Gardens",
    transitOperator: "Transport for Greater Manchester and Rail Delivery Group",
    transitModes: "bus, tram or train", // "by bus, tram or train"
    transitModesPlural: "buses, trams or trains", // "time spent on buses, trams or trains"
    mapCenter: [53.48, -2.24],
    hasTram: true,
    subreddit: "manchester", // "See what locals say" links on the area guides
    // Settings a "best areas" list uses here instead of its usual ones (see
    // BEST_LISTS in src/guides.js). Manchester rents are higher (the borough
    // average is £1,386 a month, ONS October 2026), so its young professional
    // list assumes £1,600 rather than £1,300.
    listSettings: { "young-professionals": { monthlyBudget: 1600 } },
    // Photo on the home page's city card (credited there).
    homePhoto: {
      src: "/images/areas/salford-quays.jpg",
      width: 960,
      height: 720,
      alt: "Salford Quays and the Lowry footbridge, with Manchester beyond",
      author: "Pit-yacker",
      licence: "CC BY-SA 3.0",
      licenceUrl: "http://creativecommons.org/licenses/by-sa/3.0/",
      page: "https://commons.wikimedia.org/wiki/File:Salford_Quays_from_south_bank_of_MSC,_2008.jpg",
    },
  },
  liverpool: {
    id: "liverpool",
    name: "Liverpool",
    region: "Liverpool City Region",
    regionInSentence: "the Liverpool City Region", // "Where Should I Live In the Liverpool City Region"
    path: "/liverpool",
    pageFile: "liverpool.html",
    centreLabel: "Liverpool city centre",
    centrePoint: "Church Street",
    transitOperator: "Bus Open Data Service and Rail Delivery Group",
    transitModes: "bus, train or ferry",
    transitModesPlural: "buses, trains or ferries",
    mapCenter: [53.42, -2.95],
    hasTram: false, // hides the "With a tram stop" filter
    subreddit: "Liverpool", // "See what locals say" links on the area guides
    homePhoto: {
      src: "/images/liverpool.jpg",
      width: 1280,
      height: 750,
      alt: "Liverpool's Georgian Quarter seen from the top of Liverpool Cathedral",
      author: "Lealiverpool2020",
      licence: "CC0",
      licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      page: "https://commons.wikimedia.org/wiki/File:View_of_Liverpool_from_top_of_Liverpool_Cathedral.jpg",
    },
  },
  leeds: {
    id: "leeds",
    name: "Leeds",
    region: "West Yorkshire",
    guideName: "Leeds & West Yorkshire", // page titles, e.g. "Best Areas to Live in Leeds & West Yorkshire for Families"
    path: "/leeds",
    pageFile: "leeds.html",
    centreLabel: "Leeds city centre",
    centrePoint: "Briggate",
    transitOperator: "Bus Open Data, Traveline and Rail Delivery Group",
    transitModes: "bus or train",
    transitModesPlural: "buses or trains",
    mapCenter: [53.75, -1.7],
    hasTram: false, // hides the "With a tram stop" filter
    subreddit: "Leeds", // "See what locals say" links on the area guides
    // "Where do you work?" (see src/workLocation.js). The first is the default
    // and matches centreLabel. Journey times are in each area's commuteMinutes.
    workLocations: [
      { id: "leeds", name: "Leeds city centre" },
      { id: "bradford", name: "Bradford city centre" },
      { id: "wakefield", name: "Wakefield city centre" },
      { id: "huddersfield", name: "Huddersfield town centre" },
      { id: "halifax", name: "Halifax town centre" },
    ],
    // The Leeds City Centre area photo (credited there too).
    homePhoto: {
      src: "/images/areas/leeds/leeds-city-centre.jpg",
      width: 960,
      height: 720,
      alt: "The Trinity shopping centre in Leeds city centre",
      author: "Ian S",
      licence: "CC BY-SA 2.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
      page: "https://commons.wikimedia.org/wiki/File:The_Trinity_Shopping_Centre,_Leeds_-_geograph.org.uk_-_3551901.jpg",
    },
  },
  sheffield: {
    id: "sheffield",
    name: "Sheffield",
    region: "South Yorkshire",
    guideName: "Sheffield & South Yorkshire", // page titles, e.g. "Best Areas in Sheffield & South Yorkshire for Families"
    path: "/sheffield",
    pageFile: "sheffield.html",
    centreLabel: "Sheffield city centre",
    centrePoint: "Fargate",
    transitOperator: "Bus Open Data, Traveline and Rail Delivery Group",
    transitModes: "bus, tram or train",
    transitModesPlural: "buses, trams or trains",
    mapCenter: [53.45, -1.35],
    hasTram: true, // Supertram: a stop within 1 km of the area
    subreddit: "sheffield", // "See what locals say" links on the area guides
    // "Where do you work?" (see src/workLocation.js). The first is the default
    // and matches centreLabel. Journey times are in each area's commuteMinutes.
    workLocations: [
      { id: "sheffield", name: "Sheffield city centre" },
      { id: "doncaster", name: "Doncaster city centre" },
      { id: "rotherham", name: "Rotherham town centre" },
      { id: "barnsley", name: "Barnsley town centre" },
    ],
    // The Kelham Island area photo (credited there too).
    homePhoto: {
      src: "/images/areas/sheffield/kelham-island.jpg",
      width: 960,
      height: 686,
      alt: "New flats and old works beside the River Don at Kelham Island, Sheffield",
      author: "David Hallam-Jones",
      licence: "CC BY-SA 2.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
      page: "https://commons.wikimedia.org/wiki/File:Sheffield,_S3_-_Kelham_Island_-_geograph.org.uk_-_3200990.jpg",
    },
  },
  newcastle: {
    id: "newcastle",
    name: "Newcastle",
    region: "Tyne and Wear",
    guideName: "Newcastle & Tyne and Wear", // page titles, e.g. "Best Areas in Newcastle & Tyne and Wear for Families"
    path: "/newcastle",
    pageFile: "newcastle.html",
    centreLabel: "Newcastle city centre",
    centrePoint: "Grey's Monument",
    transitOperator: "Bus Open Data, Traveline and Rail Delivery Group",
    transitModes: "bus, Metro or train",
    transitModesPlural: "buses, the Metro or trains", // "time spent on buses, the Metro or trains"
    mapCenter: [54.97, -1.6],
    hasTram: true, // Tyne and Wear Metro: a station within 1 km of the area
    tramLabel: "Metro station", // instead of "Tram stop" (see tramTerms)
    tramPhrase: "Metro station", // "With a Metro station", "has a Metro station"
    tramWord: "Metro",
    subreddit: "NewcastleUponTyne", // "See what locals say" links on the area guides
    // "Where do you work?" (see src/workLocation.js). The first is the default
    // and matches centreLabel. Journey times are in each area's commuteMinutes.
    workLocations: [
      { id: "newcastle", name: "Newcastle city centre" },
      { id: "sunderland", name: "Sunderland city centre" },
      { id: "durham", name: "Durham city centre" },
    ],
    // The Newcastle City Centre area photo (credited there too).
    homePhoto: {
      src: "/images/areas/newcastle/newcastle-city-centre.jpg",
      width: 960,
      height: 717,
      alt: "Emerson Chambers, an art nouveau building on Blackett Street, Newcastle city centre",
      author: "Harry Mitchell",
      licence: "CC BY-SA 3.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
      page: "https://commons.wikimedia.org/wiki/File:Emerson_Chambers,_Blackett_Street,_Newcastle_(08).JPG",
    },
  },
};

export const DEFAULT_CITY = "manchester";

// What a city's light rail is called on the pages. Cities set tramLabel,
// tramPhrase and tramWord only where it isn't a tram (Newcastle: the Tyne and
// Wear Metro). stop: a label ("Tram stop"); phrase: mid-sentence ("a tram
// stop"); word: the mode ("tram").
export function tramTerms(city) {
  return { stop: city?.tramLabel ?? "Tram stop", phrase: city?.tramPhrase ?? "tram stop", word: city?.tramWord ?? "tram" };
}

// Which city a page belongs to, from its web address.
export function cityFromPath(pathname = "/") {
  const id = Object.keys(CITIES).find((key) => pathname === CITIES[key].path || pathname.startsWith(`${CITIES[key].path}/`));
  return CITIES[id ?? DEFAULT_CITY];
}
