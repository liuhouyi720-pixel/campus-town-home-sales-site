import { cityKey, eligibleDaysOnMarket, groupBy, median, rankBy, rowsForQuestion } from "../dataRules.js?v=3";

export function priceRangeSales(rows) {
  const sales = [];
  for (const row of rowsForQuestion(rows)) {
    const days = eligibleDaysOnMarket(row);
    if (days !== null) sales.push({ label: cityKey(row), price: row.sale_price, days });
  }
  return sales;
}

export function cityDaysOnMarketByPrice(sales, minPrice, maxPrice) {
  const eligible = sales.filter(sale => sale.price >= minPrice && sale.price <= maxPrice);
  const byCity = groupBy(eligible, sale => sale.label);
  const cities = [...byCity.keys()].sort().map(label => {
    const sales = byCity.get(label);
    return { label, median: median(sales.map(sale => sale.days)), count: sales.length };
  });
  return { count: eligible.length, ranking: rankBy(cities, city => city.median, { ascending: true }) };
}
