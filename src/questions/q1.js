import { cityKey, groupBy, median, rankBy, rowsForQuestion } from "../dataRules.js";

export function highestMedianPrice(rows) {
  const scopedRows = rowsForQuestion(rows);
  const validByCity = groupBy(scopedRows, cityKey);
  const cities = [...new Set(rows.map(cityKey))].sort().map(label => {
    const sales = validByCity.get(label) ?? [];
    return {
      label,
      median: median(sales.map(row => row.sale_price)),
      count: sales.length
    };
  });

  return {
    count: scopedRows.length,
    ranking: rankBy(cities, city => city.median),
    unranked: cities.filter(city => city.median === null)
  };
}
