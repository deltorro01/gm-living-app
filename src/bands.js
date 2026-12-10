// Fit labels shown on the result cards and the map, from highest to lowest.
// Thresholds were re-set in December 2026 (from 92 / 82 / 65) with the
// life-stage and commute changes, so the labels appear about as often as
// before: the best match is "Excellent" in about 59% of searches (58%
// before), and about half of results are "Strong" or better. See SCORING.md.
export const FIT_BANDS = [
  { min: 89, label: "Excellent fit", color: "#059669" },
  { min: 79, label: "Strong fit", color: "#2563eb" },
  { min: 63, label: "Good fit", color: "#d97706" },
  { min: 0, label: "Worth a look", color: "#94a3b8" },
];

export function fitBand(score) {
  return FIT_BANDS.find((band) => score >= band.min);
}
