// How the finder scores and ranks areas. Shared by the finder (App.jsx) and
// the build-time "best areas" and comparison pages, so they always agree.
// See SCORING.md. Don't change weights or bands without asking first
// (CLAUDE.md rule 1).

import { applyWorkLocation } from "./workLocation.js";

export function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

export function to100(value) {
  return clamp((value / 5) * 100);
}


export function getBudgetValue(area, budgetType) {
  return budgetType === "rent" ? area.averageRent : area.averageHousePrice;
}

export function getBudgetLimit(budgetType, monthlyBudget, buyBudget) {
  return budgetType === "rent" ? monthlyBudget : buyBudget;
}

export function getAffordabilityScore(area, budgetType, monthlyBudget, buyBudget) {
  const cost = getBudgetValue(area, budgetType);
  const budget = getBudgetLimit(budgetType, monthlyBudget, buyBudget);

  if (!budget || budget <= 0) return 50;

  const ratio = cost / budget;

  if (ratio <= 1.0) return 100;
  if (ratio <= 1.1) return 78;
  if (ratio <= 1.2) return 55;
  if (ratio <= 1.35) return 30;
  return 8;
}

// Closest match: best when the area's rating equals the slider (used for nightlife,
// where a low setting can mean "somewhere quiet").
export function getPreferenceMatch(areaValue, desiredValue) {
  const diff = Math.abs(areaValue - desiredValue);
  return clamp(100 - diff * 22);
}

// Meets or beats: full marks when the area's rating is at or above the slider.
export function getAtLeastMatch(areaValue, desiredValue) {
  const shortfall = Math.max(0, desiredValue - areaValue);
  return clamp(100 - shortfall * 22);
}

// Commute curves: [minutes, score] points joined by straight lines, flat
// before the first point and after the last. The scores at the old band
// edges are unchanged (e.g. 30 minutes = 65 for "city-centre"); in between,
// the score changes gradually instead of jumping. See SCORING.md.
export const COMMUTE_CURVES = {
  "city-centre": [[10, 100], [20, 85], [30, 65], [40, 40], [60, 18]],
  balanced: [[20, 85], [30, 65], [40, 45], [60, 25]],
  space: [[25, 70], [35, 55], [55, 35]],
};

export function commuteCurve(minutes, points) {
  if (minutes <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    if (minutes <= x1) {
      const [x0, y0] = points[i - 1];
      return y0 + ((minutes - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return points[points.length - 1][1];
}

export function getCommuteScore(area, commutePreference) {
  const time = (pref) => commuteCurve(area.commuteCityMinutes, COMMUTE_CURVES[pref]);

  if (commutePreference === "city-centre") return time("city-centre");

  if (commutePreference === "balanced") {
    return clamp(
      to100(area.value) * 0.35 +
        to100(area.greenSpace) * 0.25 +
        to100(area.cycling) * 0.1 +
        time("balanced") * 0.3
    );
  }

  if (commutePreference === "space") {
    return clamp(
      to100(area.greenSpace) * 0.4 +
        to100(area.quietness) * 0.4 +
        time("space") * 0.2
    );
  }

  return 50;
}

// Family homes: are there houses here, or mostly flats? From the share of
// Land Registry sales that are houses (`homeTypes` in areas.json). Full marks
// at 70% houses or more, so only flat-heavy areas such as city centres are
// marked down (35% houses = 50, 7% = 10). Used for families only.
export const FAMILY_HOMES_FULL_MARKS = 70;

export function getFamilyHomesScore(area) {
  const houses = 100 - (area.homeTypes?.flat?.share ?? 0);
  return clamp((houses / FAMILY_HOMES_FULL_MARKS) * 100);
}

// Student areas: the family score is cut where many residents are students
// (2021 Census, full-time students of residents aged 16+, within 1.5 km:
// `census.students` in areas.json). No change at 20% or less; above that the
// cut grows steadily to 30% at 50% students or more. Families only. It starts
// at 20% because the Census figure includes sixth-formers and nearby streets.
export const STUDENT_AREA = { from: 20, to: 50, maxCut: 0.3 };

export function getStudentAreaFactor(area) {
  const share = area.census?.students ?? 0;
  const { from, to, maxCut } = STUDENT_AREA;
  return 1 - maxCut * Math.min(1, Math.max(0, (share - from) / (to - from)));
}

// The life-stage part rewards how good the area actually is: schools, safety,
// green space, value and nightlife use the area's own rating (4/5 = 80), like
// quietness, cafés and culture. The sliders' matches are used in the rest of
// the score (rankAreas), so they still count: a low nightlife setting still
// favours quieter areas there.
export function getLifeStageScore(area, lifeStage, sliderScores) {
  const scores = {
    ...sliderScores,
    nightlife: to100(area.nightlife), // only the young professional mix uses it
    schools: to100(area.schools),
    safety: to100(area.safety),
    green: to100(area.greenSpace),
    value: to100(area.value),
  };

  if (lifeStage === "young-professional") {
    return clamp(
      scores.nightlife * 0.3 +
        to100(area.cafes) * 0.2 +
        to100(area.culture) * 0.18 +
        scores.commute * 0.15 +
        scores.value * 0.07 +
        scores.safety * 0.1
    );
  }

  if (lifeStage === "family") {
    // The original family mix makes up 88%, and family homes the other 12%.
    const familyScore = clamp(
      (scores.schools * 0.26 +
        scores.green * 0.18 +
        scores.safety * 0.24 +
        to100(area.quietness) * 0.18 +
        scores.affordability * 0.06 +
        scores.commute * 0.08) *
        0.88 +
        getFamilyHomesScore(area) * 0.12
    );
    return clamp(familyScore * getStudentAreaFactor(area));
  }

  if (lifeStage === "first-time-buyer") {
    return clamp(
      scores.affordability * 0.28 +
        scores.value * 0.24 +
        scores.commute * 0.14 +
        scores.safety * 0.2 +
        to100(area.cafes) * 0.07 +
        scores.green * 0.07
    );
  }

  if (lifeStage === "downsizer") {
    return clamp(
      to100(area.quietness) * 0.28 +
        scores.green * 0.2 +
        scores.safety * 0.24 +
        scores.affordability * 0.12 +
        scores.commute * 0.08 +
        scores.schools * 0.08
    );
  }

  return 50;
}

// How much of the final score the life-stage part makes up. The shared parts
// (affordability, commute, sliders) make up the rest, in the same proportions.
// Young professionals get more, because the shared parts reward suburban
// qualities (green space, value, schools) that matter less to them; at 32%,
// cheap commuter suburbs outranked the centres. See SCORING.md.
export const DEFAULT_LIFE_STAGE_WEIGHT = 0.32;
export const LIFE_STAGE_WEIGHT = { "young-professional": 0.45 };

// Score every area for one set of finder settings (see DEFAULTS in
// urlState.js for the fields) and sort best first. Ties go to the shorter
// commute. Each area comes back with `match` (0-100) and `breakdown`.
export function rankAreas(areas, city, settings) {
  const { budgetType, monthlyBudget, buyBudget, commutePreference, lifeStage, workLocation } = settings;
  // Uses the chosen work location's journey time where the city has them;
  // otherwise the areas are unchanged.
  const scored = applyWorkLocation(areas, city, workLocation).map((area) => {
    const scores = {
      affordability: getAffordabilityScore(area, budgetType, monthlyBudget, buyBudget),
      nightlife: getPreferenceMatch(area.nightlife, settings.nightlife),
      green: getAtLeastMatch(area.greenSpace, settings.green),
      value: getAtLeastMatch(area.value, settings.value),
      schools: getAtLeastMatch(area.schools, settings.schools),
      cycling: getAtLeastMatch(area.cycling, settings.cycling),
      safety: getAtLeastMatch(area.safety, settings.safety),
      commute: getCommuteScore(area, commutePreference),
    };

    const lifeStageScore = getLifeStageScore(area, lifeStage, scores);

    // The shared parts, weighted to add up to 68%.
    const shared =
      scores.affordability * 0.18 +
      scores.commute * 0.11 +
      scores.nightlife * 0.07 +
      scores.green * 0.07 +
      scores.value * 0.07 +
      scores.schools * 0.06 +
      scores.cycling * 0.04 +
      scores.safety * 0.08;
    const lifeStageWeight = LIFE_STAGE_WEIGHT[lifeStage] ?? DEFAULT_LIFE_STAGE_WEIGHT;
    const finalScore =
      lifeStageWeight === DEFAULT_LIFE_STAGE_WEIGHT
        ? clamp(shared + lifeStageScore * DEFAULT_LIFE_STAGE_WEIGHT)
        : clamp(lifeStageScore * lifeStageWeight + shared * ((1 - lifeStageWeight) / 0.68));

    return {
      ...area,
      match: Math.round(finalScore),
      breakdown: {
        affordability: Math.round(scores.affordability),
        lifestyle: Math.round(lifeStageScore),
        commute: Math.round(scores.commute),
      },
    };
  });

  return scored.sort((a, b) => {
    if (b.match !== a.match) return b.match - a.match;
    return a.commuteCityMinutes - b.commuteCityMinutes;
  });
}
