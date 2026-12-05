import { cityKey, compareRatios, groupBy, mean, meanMedianGap, median, rankBy, rowsForQuestion } from "../dataRules.js";

export function largestMeanMedianGap(rows) {
  const scopedRows = rowsForQuestion(rows, { allPrices: true });
  const byCity = groupBy(scopedRows, cityKey);
  const cities = [...byCity.keys()].sort().map(label => {
    const prices = byCity.get(label).map(row => row.sale_price);
    const medianPrice = median(prices);
    const highPrice = Math.max(...prices);
    const remaining = prices.slice();
    remaining.splice(remaining.indexOf(highPrice), 1);

    return {
      label,
      median: medianPrice,
      mean: mean(prices),
      gap: meanMedianGap(prices, medianPrice),
      count: prices.length,
      highPrice,
      meanWithoutHigh: mean(remaining),
      medianWithoutHigh: median(remaining)
    };
  });

  return {
    count: scopedRows.length,
    ranking: rankBy(cities, city => city.gap, { compare: compareRatios }),
    unranked: cities.filter(city => city.gap === null)
  };
}
