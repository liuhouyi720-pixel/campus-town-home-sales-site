import { campusKey, groupBy, median, rowsForQuestion } from "../dataRules.js?v=5";

export const DEFAULT_BUDGET = 400_000;
export const DEFAULT_MIN_BEDROOMS = 3;
export const MILES_PER_BIN = 2;

function meetsHomeCriteria(row, maxBudget, minBedrooms) {
  return row.sale_price <= maxBudget && row.beds >= minBedrooms;
}

function validHomeMeasurements(row) {
  return Number.isFinite(row.beds) && Number.isFinite(row.miles_to_campus) && row.miles_to_campus >= 0;
}

export function campusDistanceIndex(rows) {
  const campuses = [...new Set(rows.map(campusKey))].sort();
  const eligible = rowsForQuestion(rows).filter(validHomeMeasurements);
  const byCampus = groupBy(eligible, campusKey);
  const maximum = eligible.reduce((furthest, row) => Math.max(furthest, row.miles_to_campus), 0);
  const binCount = Math.max(1, Math.ceil(maximum / MILES_PER_BIN));
  let defaultCampus = campuses[0];
  let highestCount = -1;
  for (const campus of campuses) {
    const count = (byCampus.get(campus) ?? []).filter(row => meetsHomeCriteria(row, DEFAULT_BUDGET, DEFAULT_MIN_BEDROOMS)).length;
    if (count > highestCount) {
      highestCount = count;
      defaultCampus = campus;
    }
  }
  return { campuses, byCampus, binCount, defaultCampus };
}

export function campusDistanceByBudget(index, campus, maxBudget, minBedrooms) {
  const distances = (index.byCampus.get(campus) ?? [])
    .filter(row => meetsHomeCriteria(row, maxBudget, minBedrooms)).map(row => row.miles_to_campus);
  const bins = Array.from({ length: index.binCount }, (_, index) => ({
    start: index * MILES_PER_BIN, end: (index + 1) * MILES_PER_BIN, count: 0
  }));
  for (const miles of distances) {
    // The last bin also includes its upper edge.
    const bin = Math.min(Math.floor(miles / MILES_PER_BIN), bins.length - 1);
    bins[bin].count += 1;
  }
  return { median: median(distances), count: distances.length, bins };
}
