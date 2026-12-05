import { cityKey, rowsForQuestion, salePeriod } from "../dataRules.js?v=3";

const months = [
  ["Jan", "January"], ["Feb", "February"], ["Mar", "March"], ["Apr", "April"],
  ["May", "May"], ["Jun", "June"], ["Jul", "July"], ["Aug", "August"],
  ["Sep", "September"], ["Oct", "October"], ["Nov", "November"], ["Dec", "December"]
];

export function monthlySalesIndex(rows) {
  const byCity = new Map();
  const monthsByYear = new Map();
  for (const row of rowsForQuestion(rows, { allPrices: true })) {
    const { sale_year: year, sale_month: month } = salePeriod(row);
    if (year === null) continue;

    const city = cityKey(row);
    if (!byCity.has(city)) byCity.set(city, new Map());
    const byYear = byCity.get(city);
    if (!byYear.has(year)) byYear.set(year, Array(months.length).fill(0));
    byYear.get(year)[month - 1] += 1;

    if (!monthsByYear.has(year)) monthsByYear.set(year, new Set());
    monthsByYear.get(year).add(month);
  }

  const cities = [...byCity.keys()].sort();
  const years = [...monthsByYear.keys()].sort((a, b) => b - a);
  const defaultYear = years.find(year => monthsByYear.get(year).size === months.length) ?? years[0];
  const countFor = city => byCity.get(city)?.get(defaultYear)?.reduce((sum, count) => sum + count, 0) ?? 0;
  const defaultCity = cities.reduce((best, city) => countFor(city) > countFor(best) ? city : best, cities[0]);
  return { byCity, cities, years, defaultYear, defaultCity };
}

export function monthlyCitySales(index, city, year) {
  const counts = index.byCity.get(city)?.get(year) ?? Array(months.length).fill(0);
  const peakCount = Math.max(...counts);
  const bars = months.map(([shortName, name], index) => ({
    shortName, name, count: counts[index], peak: peakCount > 0 && counts[index] === peakCount
  }));
  return {
    bars,
    peakCount,
    peaks: bars.filter(month => month.peak).map(month => month.name),
    total: counts.reduce((sum, count) => sum + count, 0)
  };
}
