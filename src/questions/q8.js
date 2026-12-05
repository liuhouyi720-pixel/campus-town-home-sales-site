import { cityKey, eligibleDaysOnMarket, groupBy, median, rankBy, rowsForQuestion } from "../dataRules.js?v=3";

export function priceRangeSales(rows) {
  const sales = [];
  for (const row of rowsForQuestion(rows)) {
    const days = eligibleDaysOnMarket(row);
    if (days !== null) sales.push({ label: cityKey(row), price: row.sale_price, days });
  }
  return { sales, cities: [...new Set(rows.map(cityKey))].sort() };
}

export function cityDaysOnMarketByPrice({ sales, cities }, minPrice, maxPrice) {
  const eligible = sales.filter(sale => sale.price >= minPrice && sale.price <= maxPrice);
  const byCity = groupBy(eligible, sale => sale.label);
  const summaries = cities.map(label => {
    if (!byCity.has(label)) return { label, median: null, count: 0 };
    const sales = byCity.get(label);
    return { label, median: median(sales.map(sale => sale.days)), count: sales.length };
  });
  return {
    count: eligible.length,
    ranking: rankBy(summaries, city => city.median, { ascending: true }),
    unranked: summaries.filter(city => city.count === 0)
  };
}
