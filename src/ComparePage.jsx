// Side-by-side comparison of two neighbouring areas, e.g.
// /manchester/compare/sale-vs-timperley. Rendered to static HTML at build time
// by scripts/prerender.mjs; it loads no app JavaScript. Pairs come from
// comparePairs() in guides.js (each area's nearest neighbours).

import SiteHeader from "./SiteHeader.jsx";
import SiteFooter from "./SiteFooter.jsx";
import { PhotoCredit, RATINGS, LEVEL } from "./AreaPage.jsx";
import { areaPath } from "./slug.js";
import { commuteShort, isInCentre } from "./commuteText.js";
import { workLocationsFor } from "./workLocation.js";
import { tramTerms } from "./cities.js";
import { distanceKm, comparisonsFor, regionText } from "./guides.js";

function money(value) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(value);
}

const CENSUS_ROWS = [
  ["familiesWithKids", "Households with children"],
  ["youngAdults", "Aged 20 to 34"],
  ["over65", "Aged 65 and over"],
  ["owned", "Own their home"],
  ["privateRented", "Rent privately"],
  ["students", "Full-time students"],
];

const ordinal = (n) => {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${s}`;
};

const commuteText = (minutes) => (isInCentre(minutes) ? "in the centre" : `${minutes} min`);

// Kept to about 60 characters where the names allow, so Google shows it in full.
export function compareTitle(a, b) {
  const full = `${a.area} vs ${b.area}: Which Is Better to Live In?`;
  return full.length <= 60 ? full : `${a.area} vs ${b.area}: Which Is Better?`;
}

// Kept under about 160 characters so Google shows it in full.
export function compareDescription(a, b, city) {
  const facts =
    `${a.area} or ${b.area}? Rent ${money(a.averageRent)} vs ${money(b.averageRent)} a month, ` +
    `homes ${money(a.averageHousePrice)} vs ${money(b.averageHousePrice)}, ` +
    `${commuteText(a.commuteCityMinutes)} vs ${commuteText(b.commuteCityMinutes)} to ${city.centreLabel}.`;
  const more = " Compare safety, schools and more.";
  return facts.length + more.length <= 160 ? facts + more : facts;
}

// Plain-English differences that matter (small ones are left out).
export function keyDifferences(a, b, city) {
  const out = [];
  const pct = (x, y) => Math.abs(x - y) / Math.max(x, y);

  const [cheapRent, dearRent] = a.averageRent <= b.averageRent ? [a, b] : [b, a];
  out.push(
    pct(a.averageRent, b.averageRent) < 0.05
      ? `Rents are about the same (${money(a.averageRent)} in ${a.area}, ${money(b.averageRent)} in ${b.area}).`
      : `${cheapRent.area} is about ${money(dearRent.averageRent - cheapRent.averageRent)} a month cheaper to rent than ${dearRent.area}.`
  );

  const [cheapBuy, dearBuy] = a.averageHousePrice <= b.averageHousePrice ? [a, b] : [b, a];
  out.push(
    pct(a.averageHousePrice, b.averageHousePrice) < 0.05
      ? `Homes sell for about the same in both.`
      : `Homes in ${cheapBuy.area} sold for about ${money(dearBuy.averageHousePrice - cheapBuy.averageHousePrice)} less than in ${dearBuy.area} (typical sale price).`
  );

  const to = workLocationsFor(city)?.[0]?.name ?? city.centreLabel;
  const diff = a.commuteCityMinutes - b.commuteCityMinutes;
  if (Math.abs(diff) >= 5) {
    const [quick, slow] = diff < 0 ? [a, b] : [b, a];
    out.push(`The weekday journey to ${to} is about ${Math.abs(diff)} minutes quicker from ${quick.area}.`);
  } else {
    out.push(`The journey to ${to} takes about as long from either.`);
  }

  if (a.train !== b.train) out.push(`${(a.train ? a : b).area} has a train station; ${(a.train ? b : a).area} doesn't.`);
  if (city.hasTram !== false && a.tram !== b.tram) out.push(`${(a.tram ? a : b).area} has a ${tramTerms(city).phrase}; ${(a.tram ? b : a).area} doesn't.`);
  return out;
}

// Ratings where one area is at least a point higher: { a: [...], b: [...] }
function ratingLeads(a, b) {
  const leads = { a: [], b: [] };
  for (const [field, label] of RATINGS) {
    const d = a[field] - b[field];
    if (d >= 1) leads.a.push(`${label} (${a[field]} vs ${b[field]})`);
    if (d <= -1) leads.b.push(`${label} (${b[field]} vs ${a[field]})`);
  }
  return leads;
}

// ranks: lifeStageRanks(city, areas) from guides.js; pairs: comparePairs(areas)
export default function ComparePage({ a, b, city, areas, photos, ranks, pairs }) {
  const km = distanceKm(a, b);
  const where = regionText(city);
  const toLabel = workLocationsFor(city) ? `To ${workLocationsFor(city)[0].name}` : "To the city centre";
  const leads = ratingLeads(a, b);
  const allFromData = Boolean(a.dataSources?.lifestyle && b.dataSources?.lifestyle);
  const finderCompare = `${city.path}?compare=${encodeURIComponent(`${a.area}|${b.area}`)}`;
  const more = [
    ...comparisonsFor(a, areas, city, pairs).filter((c) => c.other.area !== b.area).map((c) => [a, c]),
    ...comparisonsFor(b, areas, city, pairs).filter((c) => c.other.area !== a.area).map((c) => [b, c]),
  ];
  const showCensus = a.census && b.census;

  const row = (label, va, vb) => (
    <tr key={label}>
      <th scope="row">{label}</th>
      <td>{va}</td>
      <td>{vb}</td>
    </tr>
  );

  return (
    <div className="app-shell">
      <SiteHeader current={city.id} />
      <div className="page-wrap area-page">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a> <span aria-hidden="true">›</span> <a href={city.path}>{`${city.name} areas`}</a>{" "}
          <span aria-hidden="true">›</span> <span aria-current="page">{`${a.area} vs ${b.area}`}</span>
        </nav>

        <div className="panel section-gap">
          <div className="eyebrow">Compare areas · {city.region}</div>
          <h1>{`${a.area} vs ${b.area}: which is better to live in?`}</h1>
          <p className="intro-text">
            {`${a.area} (${a.borough}) and ${b.area} (${b.borough}) are about ${km.toFixed(1)} km apart. Here's how they compare on cost, commute, safety, schools and what they're like to live in.`}
          </p>
          <div className="compare-photos">
            {[a, b].map((x) =>
              photos[x.area] ? (
                <figure key={x.area} className="area-photo">
                  <img
                    src={photos[x.area].src}
                    width={photos[x.area].width}
                    height={photos[x.area].height}
                    alt={photos[x.area].alt}
                  />
                  <PhotoCredit photo={photos[x.area]} />
                </figure>
              ) : (
                <div key={x.area} />
              )
            )}
          </div>
        </div>

        <div className="panel section-gap">
          <h2>The main differences</h2>
          <ul className="glance-list plain">
            {keyDifferences(a, b, city).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          {(leads.a.length > 0 || leads.b.length > 0) && (
            <div className="glance-grid spaced-top">
              {[
                [a, leads.a],
                [b, leads.b],
              ].map(([x, list]) => (
                <div key={x.area}>
                  <h3>{`Where ${x.area} rates higher`}</h3>
                  {list.length ? (
                    <ul className="glance-list">
                      {list.map((t) => (
                        <li key={t} className="why-good">
                          <span aria-hidden="true">✓</span> {t}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">No rating is a point or more higher.</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel section-gap">
          <h2>Which suits you?</h2>
          <p className="muted">{`Where our finder ranks each area out of the ${areas.length} in ${where}, for each type of household (lower is better).`}</p>
          <table className="home-type-table pair-table">
            <thead>
              <tr>
                <th scope="col">Household</th>
                <th scope="col">{a.area}</th>
                <th scope="col">{b.area}</th>
              </tr>
            </thead>
            <tbody>
              {ranks.map(({ list, rank }) => {
                const [ra, rb] = [rank.get(a.area), rank.get(b.area)];
                return row(
                  list.who[0].toUpperCase() + list.who.slice(1),
                  <span className={ra < rb ? "compare-win" : undefined}>{ordinal(ra)}</span>,
                  <span className={rb < ra ? "compare-win" : undefined}>{ordinal(rb)}</span>
                );
              })}
            </tbody>
          </table>
          <p className="muted compact spaced-top">
            Ranked with the finder's standard settings for each household. Your own budget and priorities can change
            this.
          </p>
          <p className="spaced-top">
            <a href={finderCompare} className="btn btn-primary">
              Compare them with your own priorities
            </a>
          </p>
        </div>

        <div className="panel section-gap">
          <h2>Side by side</h2>
          <table className="home-type-table pair-table">
            <thead>
              <tr>
                <th scope="col"> </th>
                <th scope="col">{a.area}</th>
                <th scope="col">{b.area}</th>
              </tr>
            </thead>
            <tbody>
              {row("Borough", a.borough, b.borough)}
              {row("Typical rent", `${money(a.averageRent)} pcm`, `${money(b.averageRent)} pcm`)}
              {row("Typical sale price", money(a.averageHousePrice), money(b.averageHousePrice))}
              {row(toLabel, commuteShort(a.commuteCityMinutes), commuteShort(b.commuteCityMinutes))}
              {city.hasTram !== false && row(tramTerms(city).stop, a.tram ? "Yes" : "No", b.tram ? "Yes" : "No")}
              {row("Train station", a.train ? "Yes" : "No", b.train ? "Yes" : "No")}
              {RATINGS.map(([field, label]) =>
                row(label, `${a[field]}/5 · ${LEVEL[a[field]]}`, `${b[field]}/5 · ${LEVEL[b[field]]}`)
              )}
              {showCensus &&
                CENSUS_ROWS.map(([key, label]) => row(label, `${Math.round(a.census[key])}%`, `${Math.round(b.census[key])}%`))}
            </tbody>
          </table>
          <p className="muted compact spaced-top">
            {`Ratings from 1 to 5 compare the ${areas.length} areas in ${where}. `}
            {allFromData
              ? "They are worked out from official and OpenStreetMap data."
              : "Safety and schools come from official data; some other ratings are our own estimates."}
            {showCensus && " Household figures are from the 2021 Census."} Each area guide explains where its figures come
            from.
          </p>
        </div>

        <div className="panel section-gap">
          <h2>Read the full guides</h2>
          <div className="property-links">
            <a href={areaPath(a.area, city)} className="btn btn-secondary">{`Living in ${a.area}`}</a>
            <a href={areaPath(b.area, city)} className="btn btn-secondary">{`Living in ${b.area}`}</a>
          </div>
          {more.length > 0 && (
            <>
              <h2 className="spaced-top">More comparisons nearby</h2>
              <ul className="area-link-list">
                {more.map(([x, c]) => (
                  <li key={c.path}>
                    <a href={c.path}>{`${x.area} vs ${c.other.area}`}</a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <SiteFooter />
      </div>
    </div>
  );
}
