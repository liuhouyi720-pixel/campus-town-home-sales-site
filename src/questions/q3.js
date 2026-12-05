import { cityKey, compareRatios, groupBy, meanRatio, rankBy, rowsForQuestion } from "../dataRules.js";

function rankCities(rows) {
  const byCity = groupBy(rows, cityKey);
  const cities = [...byCity.keys()].sort().map(label => ({
    label,
    mean: meanRatio(byCity.get(label).map(row => row.sale_price))
  }));
  return rankBy(cities, city => city.mean, { compare: compareRatios });
}

export function compareMeanPriceRanks(rows) {
  const allRows = rowsForQuestion(rows, { allPrices: true }).filter(row => Number.isFinite(row.sale_price));
  const validRows = rowsForQuestion(rows);
  const unfiltered = rankCities(allRows);
  const filtered = rankCities(validRows);

  const filteredByCity = new Map(filtered.flatMap(({ rank, items }) =>
    items.map(({ label, mean }) => [label, { rank, mean: mean.fraction }])));

  const cities = unfiltered.flatMap(({ rank, items }) => items.map(({ label, mean }) => {
    const match = filteredByCity.get(label);
    return {
      label,
      unfiltered_rank: rank,
      unfiltered_mean: mean.fraction,
      filtered_rank: match?.rank ?? null,
      filtered_mean: match?.mean ?? null,
      rank_change: match ? rank - match.rank : null
    };
  }));
  return { cities, unfiltered, filtered };
}
