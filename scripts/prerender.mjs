// Prerender pages to static HTML so search engines see real content before
// any JavaScript runs.
//
// Runs after `vite build` (see the "build" script in package.json):
//   1. Builds a Node-friendly copy of the app (src/ssr-entry.jsx) into a
//      temporary folder.
//   2. Writes the home page (dist/index.html) as the city chooser
//      (src/HomePage.jsx), a plain page with no app JavaScript.
//   3. For each city in src/cities.js (and, after its area guides, its
//      "best areas" lists and comparison pages; see src/guides.js): renders <App /> with its default
//      settings into <div id="root"> of the city's finder page (e.g.
//      dist/manchester.html), keeping the fallback text after it and turning
//      the area names in it into links; then writes a static guide page for
//      every area to dist/<city>/<area>/index.html, using the finder page's
//      <head> with its own title, description, canonical link and share tags.
//      These pages load no JavaScript.
//   4. Writes the privacy notice, the all-areas page (/areas), the header
//      search list (dist/search-index.json), the "page not found" page
//      (dist/404.html) and dist/sitemap.xml (home page, each city page, /areas
//      every area page, the "best areas" lists and the comparison pages).
//   5. Deletes the temporary folder.
//
// On the finder pages, src/main.jsx replaces everything inside #root with the
// live app when JavaScript loads.

import { build } from "vite";
import { readFile, writeFile, rm, mkdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tempDir = resolve(root, "node_modules/.prerender-tmp");
const dist = resolve(root, "dist");

const ROOT_OPEN = '<div id="root">';

async function loadSsrModule() {
  await build({
    root,
    logLevel: "warn",
    build: {
      ssr: "src/ssr-entry.jsx",
      outDir: tempDir,
      emptyOutDir: true,
      copyPublicDir: false,
      rollupOptions: { output: { entryFileNames: "ssr.mjs" } },
    },
  });
  return import(pathToFileURL(resolve(tempDir, "ssr.mjs")).href);
}

// Find <div id="root"> ... </div> (the last </div> before </body>).
function rootSpan(html, file) {
  const start = html.indexOf(ROOT_OPEN);
  const bodyEnd = html.indexOf("</body>");
  const end = html.lastIndexOf("</div>", bodyEnd);
  if (start === -1 || bodyEnd === -1 || end <= start) {
    throw new Error(`${file}: could not find <div id="root"> ... </div>`);
  }
  const fallback = html.slice(start + ROOT_OPEN.length, end);
  if (fallback.includes("<div")) throw new Error(`${file}: unexpected <div> inside the #root fallback`);
  return { start, end, fallback };
}

function injectIntoPage(html, appHtml, file, transformFallback = (f) => f) {
  const { start, end, fallback } = rootSpan(html, file);
  return html.slice(0, start) + ROOT_OPEN + appHtml + transformFallback(fallback) + html.slice(end);
}

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Replace exactly one match, or stop the build.
function replaceOnce(html, pattern, replacement, what) {
  const matches = html.match(new RegExp(pattern.source, "g")) ?? [];
  if (matches.length !== 1) throw new Error(`area page template: expected one ${what}, found ${matches.length}`);
  return html.replace(pattern, replacement);
}

// Turn "<h2>Borough</h2> <p>Area, Area, Area.</p>" lists into links.
function linkAreaNames(fallback, ssr, city, areas) {
  const known = new Set(areas.map((a) => a.area));
  let linked = 0;
  const out = fallback.replace(/(<h2>[^<]+<\/h2>\s*<p>)([^<]+)(<\/p>)/g, (whole, open, list, close) => {
    const names = list.replace(/\.\s*$/, "").split(/,\s*/);
    if (!names.every((n) => known.has(n))) return whole; // not an area list: leave as it is
    linked += names.length;
    return open + names.map((n) => `<a href="${ssr.areaPath(n, city)}">${escapeHtml(n)}</a>`).join(", ") + "." + close;
  });
  return { out, linked };
}

function areaPageHtml(template, ssr, city, area, bodyHtml, photo) {
  const path = ssr.areaPath(area.area, city);
  return staticPageHtml(template, ssr, bodyHtml, {
    path,
    // Kept short (about 60 characters) so Google shows it in full.
    title: `Living in ${area.area}: Rent, House Prices & Commute`,
    description: ssr.areaDescription(area, city),
    crumbs: [
      ["Home", "/"],
      [`${city.name} areas`, city.path],
      [area.area, path],
    ],
    photo,
  });
}

// A plain page (no app JavaScript) built from a city finder page's <head>,
// with its own title, description, canonical link, share tags and breadcrumb.
function breadcrumbJson(ssr, crumbs) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([name, href], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: `${ssr.SITE_URL}${href}`,
    })),
  };
}

const jsonLdTag = (data) => `  <script type="application/ld+json">${JSON.stringify(data)}</script>\n  </head>`;

// With noindex (the 404 page): no canonical link, no share URL, no breadcrumb,
// and search engines are asked not to list it.
function staticPageHtml(template, ssr, bodyHtml, { path, title, description, crumbs, photo, noindex = false, jsonLd }) {
  const url = `${ssr.SITE_URL}${path}`;

  let html = template;
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`, "<title>");
  html = replaceOnce(html, /<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${escapeHtml(description)}" />`, "description");
  html = html.replace(/<meta\s+name="keywords"\s+content="[^"]*"\s*\/>\s*/, "");
  html = replaceOnce(html, /<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${url}" />`, "canonical link");
  html = replaceOnce(html, /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/, `<meta property="og:title" content="${escapeHtml(title)}" />`, "og:title");
  html = replaceOnce(html, /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/, `<meta property="og:description" content="${escapeHtml(description)}" />`, "og:description");
  html = replaceOnce(html, /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/, `<meta property="og:url" content="${url}" />`, "og:url");
  if (photo) {
    // Share image: this area's own photo instead of the general Manchester one.
    html = replaceOnce(
      html,
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:image" content="${ssr.SITE_URL}${photo.src}" />\n<meta property="og:image:alt" content="${escapeHtml(photo.alt)}" />`,
      "og:image"
    );
  }
  // Static page: drop the app's JavaScript, keep its stylesheet.
  html = replaceOnce(html, /\s*<script type="module"[^>]*><\/script>/, "", "app script");
  html = html.replace(/\s*<link rel="modulepreload"[^>]*>/g, "");
  if (noindex) {
    html = replaceOnce(html, /<meta name="robots" content="[^"]*"\s*\/>/, '<meta name="robots" content="noindex, follow" />', "robots");
    html = replaceOnce(html, /\s*<link rel="canonical" href="[^"]*"\s*\/>/, "", "canonical link");
    html = replaceOnce(html, /\s*<meta property="og:url" content="[^"]*"\s*\/>/, "", "og:url");
  } else {
    html = html.replace("</head>", jsonLdTag(breadcrumbJson(ssr, crumbs)));
    if (jsonLd) html = html.replace("</head>", jsonLdTag(jsonLd));
  }

  const { start, end } = rootSpan(html, "page template");
  return html.slice(0, start) + ROOT_OPEN + bodyHtml + html.slice(end);
}

function sitemap(ssr, today) {
  const urls = [{ loc: `${ssr.SITE_URL}/`, priority: "1.0" }];
  for (const city of Object.values(ssr.CITIES)) {
    urls.push({ loc: `${ssr.SITE_URL}${city.path}`, priority: "0.9" });
    if (city === Object.values(ssr.CITIES)[0]) urls.push({ loc: `${ssr.SITE_URL}/areas`, priority: "0.6" });
    const areas = ssr.cityData[city.id].areas;
    for (const list of [...ssr.guides.BEST_LISTS, ssr.guides.CHEAPEST_LIST]) urls.push({ loc: `${ssr.SITE_URL}${ssr.guides.listPath(list, city)}`, priority: "0.8" });
    for (const a of areas) urls.push({ loc: `${ssr.SITE_URL}${ssr.areaPath(a.area, city)}`, priority: "0.7" });
    for (const [a, b] of ssr.guides.comparePairs(areas)) urls.push({ loc: `${ssr.SITE_URL}${ssr.guides.comparePath(a, b, city)}`, priority: "0.5" });
  }
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls
      .map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`)
      .join("\n") +
    "\n</urlset>\n"
  );
}

try {
  const ssr = await loadSsrModule();

  // The contact email in src/site.js must be real before the site goes live.
  if (ssr.CONTACT_IS_PLACEHOLDER) {
    if (process.env.VERCEL_ENV === "production") {
      throw new Error("src/site.js still has the placeholder contact email. Add the real address before publishing.");
    }
    console.warn("WARNING: src/site.js has the placeholder contact email (fine for testing, blocked on the live site).");
  }

  const React = await import("react");
  const { renderToString, renderToStaticMarkup } = await import("react-dom/server");
  const cities = Object.values(ssr.CITIES);
  const homeCity = cities[0]; // its page's <head> is the template for the privacy notice

  // Read every city's finder page before changing anything (also the template
  // for its area guides).
  const templates = {};
  for (const city of cities) templates[city.id] = await readFile(resolve(dist, city.pageFile), "utf8");

  // 1. Home page: the city chooser, a plain page with no app JavaScript. It
  // keeps index.html's own title and share tags. home-redirect.js sends old
  // shared links (/?rent=... from when the home page was the Manchester
  // finder) on to /manchester with the same settings.
  const indexFile = resolve(dist, "index.html");
  let indexHtml = await readFile(indexFile, "utf8");
  const homeBody = renderToStaticMarkup(
    React.createElement(ssr.HomePage, { cities: cities.map((city) => ({ city, areas: ssr.cityData[city.id].areas })) })
  );
  indexHtml = replaceOnce(indexHtml, /\s*<script type="module"[^>]*><\/script>/, "", "app script");
  indexHtml = indexHtml.replace(/\s*<link rel="modulepreload"[^>]*>/g, "");
  indexHtml = indexHtml.replace("<head>", '<head>\n    <script src="/home-redirect.js"></script>');
  // Tells search engines the site's name (shown above results in Google).
  indexHtml = indexHtml.replace(
    "</head>",
    jsonLdTag({ "@context": "https://schema.org", "@type": "WebSite", name: "Where Should I Live?", alternateName: "Where Should I Live In The UK", url: `${ssr.SITE_URL}/` })
  );
  const { start: homeStart, end: homeEnd } = rootSpan(indexHtml, "dist/index.html");
  await writeFile(indexFile, indexHtml.slice(0, homeStart) + ROOT_OPEN + homeBody + indexHtml.slice(homeEnd));
  console.log("wrote dist/index.html (city chooser)");

  let pageCount = 1;
  for (const city of cities) {
    const { areas, photos } = ssr.cityData[city.id];
    const template = templates[city.id];
    const file = `dist/${city.pageFile}`;

    // 2. The city's finder page
    const appHtml = renderToString(React.createElement(ssr.App, { city, areas }));
    let linkedCount = 0;
    let page = injectIntoPage(template, appHtml, file, (fallback) => {
      const { out, linked } = linkAreaNames(fallback, ssr, city, areas);
      linkedCount = linked;
      // The app above already has the page's <h1>, so the fallback's heading
      // becomes an <h2> (one main heading per page).
      return out.replace(/<h1>([^<]*)<\/h1>/, "<h2>$1</h2>");
    });
    page = page.replace(
      "</head>",
      jsonLdTag(
        breadcrumbJson(ssr, [
          ["Home", "/"],
          [`${city.name} areas`, city.path],
        ])
      )
    );
    if (linkedCount !== areas.length) {
      throw new Error(`${file}: linked ${linkedCount} area names, expected ${areas.length}`);
    }
    await writeFile(resolve(dist, city.pageFile), page);
    console.log(`prerendered ${file} (${linkedCount} area names linked)`);

    // 3. The city's area guide pages
    for (const area of areas) {
      const photo = photos[area.area];
      const body = renderToStaticMarkup(React.createElement(ssr.AreaPage, { area, areas, photo, city }));
      const dir = resolve(dist, city.path.replace(/^\//, ""), ssr.areaSlug(area.area));
      await mkdir(dir, { recursive: true });
      await writeFile(resolve(dir, "index.html"), areaPageHtml(template, ssr, city, area, body, photo));
    }
    console.log(`wrote ${areas.length} area pages to dist${city.path}/<area>/index.html`);
    pageCount += 1 + areas.length;

    // 3b. "Best areas" lists, e.g. /manchester/best-areas-for-families
    const { guides } = ssr;
    const slugs = new Set(areas.map((a) => ssr.areaSlug(a.area)));
    for (const s of [...guides.ALL_LIST_SLUGS, "compare"]) {
      if (slugs.has(s)) throw new Error(`${city.id}: an area guide would clash with /${city.id}/${s}`);
    }
    const inDist = (path) => resolve(dist, path.replace(/^\//, ""));
    for (const list of [...guides.BEST_LISTS, guides.CHEAPEST_LIST]) {
      const cheapest = list === guides.CHEAPEST_LIST;
      const ranked = cheapest ? guides.cheapestNearCentre(city, areas) : guides.bestAreas(list, city, areas);
      const path = guides.listPath(list, city);
      const heading = guides.listHeading(list, city);
      const body = renderToStaticMarkup(React.createElement(ssr.BestAreasPage, { list, city, areas, ranked, photos }));
      // Titles and descriptions are kept short enough for Google to show in full.
      const fullTitle = `Best Areas to Live in ${guides.guideName(city)} for ${list.whoTitle}`;
      const describe = (n) => {
        const top = ranked.slice(0, n).map((a) => a.area).join(", ");
        return cheapest
          ? `The ${city.region} areas with the lowest rents within ${list.minutes} minutes of ${city.centreLabel}, including ${top}.`
          : `The top 10 areas in ${city.region} for ${list.who}, ranked on cost, commute, safety and schools: ${top} and more.`;
      };
      const description = [3, 2, 1].map(describe).find((d) => d.length <= 160) ?? describe(1);
      await mkdir(inDist(path), { recursive: true });
      await writeFile(
        resolve(inDist(path), "index.html"),
        staticPageHtml(template, ssr, body, {
          path,
          title: cheapest
            ? `Cheapest Areas to Rent Near ${city.name} City Centre`
            : [fullTitle, fullTitle.replace("Best Areas to Live in", "Best Areas in"), `Best Areas in ${city.name} for ${list.whoTitle}`].find(
                (t) => t.length <= 60
              ) ?? `Best Areas in ${city.name} for ${list.whoTitle}`,
          description,
          crumbs: [
            ["Home", "/"],
            [`${city.name} areas`, city.path],
            [heading, path],
          ],
          photo: photos[ranked[0].area],
          jsonLd: {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: heading,
            itemListElement: ranked.map((a, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: a.area,
              url: `${ssr.SITE_URL}${ssr.areaPath(a.area, city)}`,
            })),
          },
        })
      );
      pageCount += 1;
    }

    // 3c. Comparisons of neighbouring areas, e.g. /manchester/compare/sale-vs-timperley
    const pairs = guides.comparePairs(areas);
    const ranks = guides.lifeStageRanks(city, areas);
    for (const [a, b] of pairs) {
      const path = guides.comparePath(a, b, city);
      const body = renderToStaticMarkup(React.createElement(ssr.ComparePage, { a, b, city, areas, photos, ranks, pairs }));
      await mkdir(inDist(path), { recursive: true });
      await writeFile(
        resolve(inDist(path), "index.html"),
        staticPageHtml(template, ssr, body, {
          path,
          title: ssr.compareTitle(a, b),
          description: ssr.compareDescription(a, b, city),
          crumbs: [
            ["Home", "/"],
            [`${city.name} areas`, city.path],
            [`${a.area} vs ${b.area}`, path],
          ],
          photo: photos[a.area] ?? photos[b.area],
        })
      );
    }
    pageCount += pairs.length;
    console.log(`wrote 5 lists and ${pairs.length} comparison pages for ${city.id}`);
  }

  // 4. Privacy notice
  const privacyBody = renderToStaticMarkup(React.createElement(ssr.PrivacyPage));
  await mkdir(resolve(dist, "privacy"), { recursive: true });
  await writeFile(
    resolve(dist, "privacy", "index.html"),
    staticPageHtml(templates[homeCity.id], ssr, privacyBody, {
      path: "/privacy",
      title: "Privacy notice | Where Should I Live?",
      description: "How Where Should I Live uses information: what Google Analytics records, cookies, the map, hosting and your rights.",
      crumbs: [
        ["Home", "/"],
        ["Privacy", "/privacy"],
      ],
    })
  );
  console.log("wrote dist/privacy/index.html");

  // 4b. All areas page and the header search list
  const allCities = cities.map((city) => ({ city, areas: ssr.cityData[city.id].areas }));
  const allAreasBody = renderToStaticMarkup(React.createElement(ssr.AllAreasPage, { cities: allCities }));
  await mkdir(resolve(dist, "areas"), { recursive: true });
  await writeFile(
    resolve(dist, "areas", "index.html"),
    staticPageHtml(templates[homeCity.id], ssr, allAreasBody, {
      path: "/areas",
      title: "All areas | Where Should I Live?",
      description: "Guides to every area covered: Greater Manchester, the Liverpool City Region, West Yorkshire and South Yorkshire, by city and borough.",
      crumbs: [
        ["Home", "/"],
        ["All areas", "/areas"],
      ],
    })
  );
  const searchIndex = ssr.buildSearchIndex(ssr.CITIES, ssr.cityData);
  await writeFile(resolve(dist, "search-index.json"), JSON.stringify(searchIndex));
  console.log(`wrote dist/areas/index.html and dist/search-index.json (${searchIndex.length} entries)`);
  pageCount += 1;

  // 4c. "Page not found" (Vercel shows dist/404.html for unknown addresses).
  // Not listed in the sitemap.
  const notFoundBody = renderToStaticMarkup(React.createElement(ssr.NotFoundPage, { cities: allCities }));
  await writeFile(
    resolve(dist, "404.html"),
    staticPageHtml(templates[homeCity.id], ssr, notFoundBody, {
      path: "/404",
      title: "Page not found | Where Should I Live?",
      description: "This page doesn't exist. Find the right place to live in Greater Manchester, Liverpool, West Yorkshire or South Yorkshire.",
      noindex: true,
    })
  );
  console.log("wrote dist/404.html");

  // 5. Sitemap
  const today = new Date().toISOString().slice(0, 10);
  await writeFile(resolve(dist, "sitemap.xml"), sitemap(ssr, today));
  console.log(`wrote dist/sitemap.xml (${pageCount} pages)`);
} finally {
  await rm(tempDir, { recursive: true, force: true });
}
