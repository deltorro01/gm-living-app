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

export function getCommuteScore(area, commutePreference) {
  if (commutePreference === "city-centre") {
    if (area.commuteCityMinutes <= 10) return 100;
    if (area.commuteCityMinutes <= 20) return 85;
    if (area.commuteCityMinutes <= 30) return 65;
    if (area.commuteCityMinutes <= 40) return 40;
    return 18;
  }

  if (commutePreference === "balanced") {
    return clamp(
      to100(area.value) * 0.35 +
        to100(area.greenSpace) * 0.25 +
        to100(area.cycling) * 0.1 +
        (area.commuteCityMinutes <= 20
          ? 85
          : area.commuteCityMinutes <= 30
            ? 65
            : area.commuteCityMinutes <= 40
              ? 45
              : 25) *
          0.3
    );
  }

  if (commutePreference === "space") {
    return clamp(
      to100(area.greenSpace) * 0.4 +
        to100(area.quietness) * 0.4 +
        (area.commuteCityMinutes <= 25
          ? 70
          : area.commuteCityMinutes <= 35
            ? 55
            : 35) *
          0.2
    );
  }

  return 50;
}

export function getLifeStageScore(area, lifeStage, scores) {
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
    return clamp(
      scores.schools * 0.26 +
        scores.green * 0.18 +
        scores.safety * 0.24 +
        to100(area.quietness) * 0.18 +
        scores.affordability * 0.06 +
        scores.commute * 0.08
    );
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

    const finalScore = clamp(
      scores.affordability * 0.18 +
        lifeStageScore * 0.32 +
        scores.commute * 0.11 +
        scores.nightlife * 0.07 +
        scores.green * 0.07 +
        scores.value * 0.07 +
        scores.schools * 0.06 +
        scores.cycling * 0.04 +
        scores.safety * 0.08
    );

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
