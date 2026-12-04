// Every area the site covers, by city and borough, at /areas. Rendered to
// static HTML at build time by scripts/prerender.mjs; it loads no app
// JavaScript. The header search sends people here if its script hasn't
// loaded, and public/search.js narrows the list to a search (?q=...).

import SiteHeader from "./SiteHeader.jsx";
import SiteFooter from "./SiteFooter.jsx";
import { areaPath } from "./slug.js";
import GuideLinks from "./GuideLinks.jsx";

// cities: [{ city, areas }]
export default function AllAreasPage({ cities }) {
  const total = cities.reduce((n, c) => n + c.areas.length, 0);
  return (
    <div className="app-shell">
      <SiteHeader />
      <div className="page-wrap text-page">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a> <span aria-hidden="true">›</span> <span aria-current="page">All areas</span>
        </nav>

        <div className="panel section-gap all-areas">
          <h1>All areas</h1>
          <p className="muted" data-search-summary="">
            {`Guides to all ${total} areas the site covers, by city and borough.`}
          </p>
          <p className="muted search-no-results" hidden>
            No areas match your search. Try another spelling, or browse the list below.
          </p>

          {cities.map(({ city, areas }) => (
            <section key={city.id} className="all-areas-city" data-search-group="">
              <h2>
                <a href={city.path}>{city.region}</a>
              </h2>
              {[...new Set(areas.map((a) => a.borough))].sort().map((borough) => (
                <div key={borough} className="all-areas-borough" data-search-group="">
                  <h3>{borough}</h3>
                  <ul className="area-link-list">
                    {areas
                      .filter((a) => a.borough === borough)
                      .map((a) => (
                        <li key={a.area} data-search-name={`${a.area} ${borough} ${city.region}`}>
                          <a href={areaPath(a.area, city)}>{a.area}</a>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </section>
          ))}
        </div>

        <div className="panel section-gap">
          <h2>Best areas lists</h2>
          <div className="guide-columns">
            {cities.map(({ city }) => (
              <div key={city.id}>
                <h3>
                  <a href={city.path}>{city.region}</a>
                </h3>
                <GuideLinks city={city} />
              </div>
            ))}
          </div>
        </div>

        <SiteFooter />
      </div>
    </div>
  );
}
