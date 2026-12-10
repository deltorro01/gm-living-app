// Entry point for the build-time prerender (scripts/prerender.mjs).
// Not used in the browser.
import manchesterAreas from "./data/manchester/areas.json";
import manchesterPhotos from "./data/manchester/areaPhotos.json";
import liverpoolAreas from "./data/liverpool/areas.json";
import liverpoolPhotos from "./data/liverpool/areaPhotos.json";
import leedsAreas from "./data/leeds/areas.json";
import leedsPhotos from "./data/leeds/areaPhotos.json";
import sheffieldAreas from "./data/sheffield/areas.json";
import sheffieldPhotos from "./data/sheffield/areaPhotos.json";
import newcastleAreas from "./data/newcastle/areas.json";
import newcastlePhotos from "./data/newcastle/areaPhotos.json";

export { default as App } from "./App.jsx";
export { default as AreaPage, areaDescription } from "./AreaPage.jsx";
export { areaSlug, areaPath, SITE_URL } from "./slug.js";
export { default as PrivacyPage } from "./PrivacyPage.jsx";
export { default as HomePage } from "./HomePage.jsx";
export { default as AllAreasPage } from "./AllAreasPage.jsx";
export { default as NotFoundPage } from "./NotFoundPage.jsx";
export { default as BestAreasPage } from "./BestAreasPage.jsx";
export { default as ComparePage, compareTitle, compareDescription } from "./ComparePage.jsx";
export * as guides from "./guides.js";
export { buildSearchIndex } from "./searchIndex.js";
export { CONTACT_IS_PLACEHOLDER } from "./site.js";
export { CITIES } from "./cities.js";

// Every city's data, keyed by city id (see src/cities.js).
export const cityData = {
  manchester: { areas: manchesterAreas, photos: manchesterPhotos },
  liverpool: { areas: liverpoolAreas, photos: liverpoolPhotos },
  leeds: { areas: leedsAreas, photos: leedsPhotos },
  sheffield: { areas: sheffieldAreas, photos: sheffieldPhotos },
  newcastle: { areas: newcastleAreas, photos: newcastlePhotos },
};
