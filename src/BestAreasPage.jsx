// "Best areas for…" pages, e.g. /manchester/best-areas-for-families and
// /leeds/cheapest-areas-near-the-city-centre. Rendered to static HTML at build
// time by scripts/prerender.mjs; they load no app JavaScript.

import SiteHeader from "./SiteHeader.jsx";
import SiteFooter from "./SiteFooter.jsx";
import { PhotoCredit } from "./AreaPage.jsx";
import { areaPath } from "./slug.js";
import { commuteShort } from "./commuteText.js";
import { areaHighlights, areaTags } from "./areaSummary.js";
import { fitBand } from "./bands.js";
import { workLocationsFor } from "./workLocation.js";
import { tramTerms } from "./cities.js";
import { BEST_LISTS, CHEAPEST_LIST, listPath, listHeading, finderLinkFor, listBudgetText, regionText } from "./guides.js";

function money(value) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(value);
}

// Headline, intro and method text for one list.
export function listText(list, city, areas) {
  const where = regionText(city);
  const to = workLocationsFor(city)?.[0]?.name ?? city.centreLabel;
  if (list === CHEAPEST_LIST) {
    return {
      heading: listHeading(list, city),
      intro: `The ${where} areas with the lowest typical rents that are no more than ${list.minutes} minutes from ${city.centreLabel} by public transport on a weekday morning.`,
      method: `Areas are included when the typical weekday morning journey to ${city.centreLabel} takes ${list.minutes} minutes or less on board, from the bus, ${tramTerms(city).word} and train timetables, and are sorted by typical rent. Rents are estimates for each area, scaled to official borough averages (ONS), so treat small differences with care.`,
    };
  }
  return {
    heading: listHeading(list, city),
    intro: `The top 10 of the ${areas.length} areas in ${where}, ranked by our finder for ${list.who} ${listBudgetText(list, city)}, with a daily commute to ${to}.`,
    method: `This list uses exactly the same scoring as the finder: it weighs affordability, commute, safety, schools, green space and the other ratings in the mix that suits ${list.who}. Your own budget and priorities will change the order, so use the finder to rank every area for you. ${
      areas.every((a) => a.dataSources?.lifestyle)
        ? "The ratings are worked out from official and OpenStreetMap data and compare areas within this city region."
        : "Some ratings are our own estimates rather than official figures; each area guide says which."
    }`,
  };
}

function Reasons({ area, areas }) {
  const { goodFor } = areaHighlights(area);
  const points = [...areaTags(area, areas), ...goodFor].slice(0, 3);
  return points.length ? <p className="best-reasons">{points.join(" · ")}</p> : null;
}

// list: an entry of BEST_LISTS or CHEAPEST_LIST; ranked: its areas, best first
export default function BestAreasPage({ list, city, areas, ranked, photos }) {
  const { heading, intro, method } = listText(list, city, areas);
  const isCheapest = list === CHEAPEST_LIST;
  const toLabel = workLocationsFor(city) ? `To ${workLocationsFor(city)[0].name}` : "To the city centre";
  const otherLists = [...BEST_LISTS, CHEAPEST_LIST].filter((l) => l !== list);

  return (
    <div className="app-shell">
      <SiteHeader current={city.id} />
      <div className="page-wrap area-page">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a> <span aria-hidden="true">›</span> <a href={city.path}>{`${city.name} areas`}</a>{" "}
          <span aria-hidden="true">›</span> <span aria-current="page">{heading}</span>
        </nav>

        <div className="panel section-gap">
          <div className="eyebrow">{city.region}</div>
          <h1>{heading}</h1>
          <p className="intro-text">{intro}</p>
          <div className="property-links">
            <a href={isCheapest ? city.path : finderLinkFor(list, city)} className="btn btn-primary">
              Rank every area for your own budget
            </a>
          </div>
        </div>

        <ol className="best-list">
          {ranked.map((area, i) => {
            const photo = photos[area.area];
            return (
              <li key={area.area} className="panel section-gap best-item">
                {photo && (
                  <figure className="area-photo best-photo">
                    <img src={photo.src} width={photo.width} height={photo.height} alt={photo.alt} loading="lazy" />
                    <PhotoCredit photo={photo} />
                  </figure>
                )}
                <div className="best-body">
                  <h2>
                    <span className="best-rank">{i + 1}.</span> <a href={areaPath(area.area, city)}>{area.area}</a>
                    <span className="muted best-borough"> {area.borough}</span>
                  </h2>
                  <Reasons area={area} areas={areas} />
                  <div className="fact-grid">
                    <div className="fact">
                      <span className="fact-label">Typical rent</span>
                      <strong>{money(area.averageRent)} pcm</strong>
                    </div>
                    <div className="fact">
                      <span className="fact-label">Typical sale price</span>
                      <strong>{money(area.averageHousePrice)}</strong>
                    </div>
                    <div className="fact">
                      <span className="fact-label">{toLabel}</span>
                      <strong>{commuteShort(area.commuteCityMinutes)}</strong>
                    </div>
                    {!isCheapest && (
                      <div className="fact">
                        <span className="fact-label">Finder match</span>
                        <strong>
                          {area.match}% · {fitBand(area.match).label}
                        </strong>
                      </div>
                    )}
                  </div>
                  <p className="spaced-top">
                    <a href={areaPath(area.area, city)}>{`Read the ${area.area} area guide`}</a>
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="panel section-gap">
          <h2>How this list is made</h2>
          <p>{method}</p>
          <h2 className="spaced-top">{`More lists for ${regionText(city)}`}</h2>
          <ul className="area-link-list">
            {otherLists.map((l) => (
              <li key={l.id}>
                <a href={listPath(l, city)}>{listHeading(l, city)}</a>
              </li>
            ))}
          </ul>
          <p className="spaced-top">
            <a href={city.path} className="btn btn-secondary">
              {`Compare all ${areas.length} areas`}
            </a>
          </p>
        </div>

        <SiteFooter />
      </div>
    </div>
  );
}
