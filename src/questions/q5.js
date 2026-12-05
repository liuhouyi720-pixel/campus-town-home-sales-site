import { campusKey, eligibleDaysOnMarket, median, rankBy, rowsForQuestion } from "../dataRules.js?v=3";

export function campusMedianDaysOnMarket(rows) {
  const byCampus = new Map([...new Set(rows.map(campusKey))].sort().map(label => [label, []]));
  let count = 0;
  for (const row of rowsForQuestion(rows)) {
    const days = eligibleDaysOnMarket(row);
    if (days === null) continue;
    byCampus.get(campusKey(row)).push(days);
    count += 1;
  }

  const campuses = [...byCampus].map(([label, values]) => ({
    label,
    median: median(values),
    count: values.length
  }));
  return {
    count,
    ranking: rankBy(campuses, campus => campus.median),
    unranked: campuses.filter(campus => campus.median === null)
  };
}
