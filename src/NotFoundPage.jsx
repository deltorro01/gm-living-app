// The "page not found" page (dist/404.html), which Vercel shows for any
// address that doesn't exist. Rendered to static HTML at build time by
// scripts/prerender.mjs; it loads no app JavaScript.

import SiteHeader from "./SiteHeader.jsx";
import SiteFooter from "./SiteFooter.jsx";

// cities: [{ city, areas }]
export default function NotFoundPage({ cities }) {
  return (
    <div className="app-shell">
      <SiteHeader />
      <div className="page-wrap text-page">
        <div className="panel section-gap">
          <h1>Page not found</h1>
          <p>
            Sorry, there's no page at this address. It may have moved, or the link may have a typing mistake. Use the
            search at the top of the page, or start from one of these:
          </p>
          <ul>
            {cities.map(({ city, areas }) => (
              <li key={city.id}>
                <a href={city.path}>{`Where should I live in ${city.region}?`}</a>
                {` (${areas.length} areas)`}
              </li>
            ))}
            <li>
              <a href="/areas">All area guides</a>
            </li>
            <li>
              <a href="/">Home page</a>
            </li>
          </ul>
        </div>
        <SiteFooter />
      </div>
    </div>
  );
}
