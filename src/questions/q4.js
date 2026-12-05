import { campusKey, compareRatios, groupBy, median, rankBy, rowsForQuestion } from "../dataRules.js";

export function compareCampusMedians(rows) {
  const eligible = rowsForQuestion(rows).filter(row => row.sale_year === 2024 || row.sale_year === 2025);
  const byCampus = groupBy(eligible, campusKey);
  const campuses = [...new Set(rows.map(campusKey))].sort().map(label => {
    const byYear = groupBy(byCampus.get(label) ?? [], row => row.sale_year);
    const median_2024 = median((byYear.get(2024) ?? []).map(row => row.sale_price));
    const median_2025 = median((byYear.get(2025) ?? []).map(row => row.sale_price));
    const difference = median_2024 === null || median_2025 === null ? null : median_2025 - median_2024;
    // Medians of integer prices can end in half dollars. Compare the ratios as integers.
    const change = difference === null ? null : {
      numerator: difference * 2,
      denominator: median_2024 * 2,
      fraction: difference / median_2024
    };
    return { label, median_2024, median_2025, difference, pct_change: change?.fraction ?? null, change };
  });
  return {
    ranking: rankBy(campuses, campus => campus.change, { compare: compareRatios }),
    unranked: campuses.filter(campus => campus.change === null)
  };
}
