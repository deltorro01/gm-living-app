// The home page at /: choose a city, then go to its finder. Rendered to static
// HTML at build time by scripts/prerender.mjs; it loads no app JavaScript.

import SiteHeader from "./SiteHeader.jsx";
import SiteFooter from "./SiteFooter.jsx";
import { PhotoCredit } from "./AreaPage.jsx";
import GuideLinks from "./GuideLinks.jsx";

// cities: [{ city, areas }] in the order to show them.
export default function HomePage({ cities }) {
  return (
    <div className="app-shell">
      <SiteHeader current="home" />
      <div className="page-wrap home-page">
        <div className="panel section-gap">
          <h1 className="page-title">Find the right place to live</h1>
          <p className="intro-text">
            Tell us your budget, commute and what matters to you, and we'll rank the areas by how well they fit. Rents,
            house prices, safety, schools and travel times come from official data. Choose a city to start.
          </p>
        </div>

        <div className="city-cards">
          {cities.map(({ city, areas }) => {
            const boroughs = [...new Set(areas.map((a) => a.borough))];
            return (
              <section key={city.id} className="panel city-card" aria-labelledby={`city-${city.id}`}>
                {city.homePhoto && (
                  <figure className="area-photo">
                    <a href={city.path} tabIndex={-1} aria-hidden="true">
                      <img src={city.homePhoto.src} width={city.homePhoto.width} height={city.homePhoto.height} alt="" />
                    </a>
                    <PhotoCredit photo={city.homePhoto} />
                  </figure>
                )}
                <h2 id={`city-${city.id}`}>{city.region}</h2>
                <p className="muted">
                  {areas.length} areas across {boroughs.length} boroughs: {boroughs.join(", ")}.
                </p>
                <a className="btn btn-primary city-card-btn" href={city.path}>
                  Find your area in {city.name}
                </a>
              </section>
            );
          })}
        </div>

        <div className="panel section-gap">
          <h2>Best areas to live</h2>
          <p className="muted">Top 10 lists for different households, ranked by our finder.</p>
          <div className="guide-columns">
            {cities.map(({ city }) => (
              <div key={city.id}>
                <h3>{city.region}</h3>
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
