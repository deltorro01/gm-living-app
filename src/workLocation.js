// "Where do you work?": cities with more than one big centre (e.g. West
// Yorkshire) list their work locations in src/cities.js:
//
//   workLocations: [{ id: "leeds", name: "Leeds city centre" }, ...]
//
// and each area has a journey time to each one in areas.json:
//
//   commuteMinutes: { leeds: 18, bradford: 31, ... }
//
// The chosen place's time is put in `commuteCityMinutes` before scoring, so
// the commute bands, explanations, sorting and labels work exactly as for a
// one-centre city. Cities without work locations (Manchester, Liverpool) get
// their areas back unchanged, so their results don't move.

export function workLocationsFor(city) {
  return city?.workLocations?.length ? city.workLocations : null;
}

// The chosen location, or the first one. Shared links are untrusted, so an
// unknown id falls back to the first location.
export function chosenWorkLocation(city, workId) {
  const list = workLocationsFor(city);
  if (!list) return null;
  return list.find((w) => w.id === workId) ?? list[0];
}

export function applyWorkLocation(areas, city, workId) {
  const work = chosenWorkLocation(city, workId);
  if (!work) return areas;
  return areas.map((area) => {
    const minutes = area.commuteMinutes?.[work.id];
    return minutes == null ? area : { ...area, commuteCityMinutes: minutes };
  });
}

// What the commute time is measured to, for labels: "the city centre" for a
// one-centre city, otherwise the chosen place, e.g. "Bradford city centre".
export function commuteDestination(city, workId) {
  return chosenWorkLocation(city, workId)?.name ?? "the city centre";
}
