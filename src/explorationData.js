import { campusKey, cityKey, eligibleDaysOnMarket, groupBy, MAX_SALE_PRICE, median, MIN_SALE_PRICE, rowsForQuestion } from "./dataRules.js?v=6";

export const featureFields = { garage: "has_garage", basement: "has_basement", fireplace: "has_fireplace" };
export const featureOptions = ["any", "yes", "no", "unknown"];
export const defaults = { place: "", year: "", beds: "", min: MIN_SALE_PRICE, max: MAX_SALE_PRICE, garage: "any", basement: "any", fireplace: "any" };

export function featureValue(value) {
  if (value === 1) return "yes";
  if (value === 0) return "no";
  return "unknown";
}

export function explorationData(rows) {
  const campuses = [...new Set(rows.map(campusKey))].sort();
  const cities = [...new Set(rows.map(cityKey))].sort();
  const years = [...new Set(rows.map(row => row.sale_year).filter(Number.isInteger))].sort((a, b) => b - a).map(String);
  const beds = [...new Set(rows.map(row => row.beds).filter(Number.isInteger))].sort((a, b) => a - b).map(String);
  const places = new Map(campuses.map(name => [`campus:${name}`, name]).concat(cities.map(name => [`city:${name}`, name])));
  const sales = rowsForQuestion(rows).map(row => ({
    campus: campusKey(row), city: cityKey(row), price: row.sale_price, year: String(row.sale_year), beds: String(row.beds),
    days: eligibleDaysOnMarket(row), miles: row.miles_to_campus,
    ...Object.fromEntries(Object.entries(featureFields).map(([key, field]) => [key, featureValue(row[field])]))
  }));
  return { campuses, cities, years, beds, places, sales };
}

export function readExploreFilters(params, { places, years, beds }) {
  const readBound = key => {
    const value = Number(params.get(key));
    return Number.isSafeInteger(value) && value >= MIN_SALE_PRICE && value <= MAX_SALE_PRICE ? value : defaults[key];
  };
  const place = params.get("place");
  const year = params.get("year");
  const bedrooms = params.get("beds");
  const min = readBound("min");
  const max = readBound("max");
  return {
    place: places.has(place) ? place : defaults.place,
    year: years.includes(year) ? year : defaults.year,
    beds: beds.includes(bedrooms) ? bedrooms : defaults.beds,
    min: min <= max ? min : defaults.min,
    max: min <= max ? max : defaults.max,
    ...Object.fromEntries(Object.keys(featureFields).map(key => {
      const value = params.get(key);
      return [key, featureOptions.includes(value) ? value : defaults[key]];
    }))
  };
}

export function writeExploreFilters(url, filters) {
  for (const [key, fallback] of Object.entries(defaults)) {
    if (filters[key] === fallback) url.searchParams.delete(key);
    else url.searchParams.set(key, filters[key]);
  }
  return url;
}

export function matchPlace(sale, place) {
  if (!place) return true;
  const separator = place.indexOf(":");
  return sale[place.slice(0, separator)] === place.slice(separator + 1);
}

export function explorationSales(sales, filters) {
  const features = Object.keys(featureFields).filter(key => filters[key] !== "any");
  return sales.filter(row => row.price >= filters.min && row.price <= filters.max
    && (!filters.year || row.year === filters.year)
    && (!filters.beds || row.beds === filters.beds)
    && features.every(key => row[key] === filters[key]));
}

export function saleSummary(rows) {
  return {
    count: rows.length,
    price: median(rows.map(row => row.price)),
    days: median(rows.map(row => row.days).filter(Number.isFinite)),
    miles: median(rows.map(row => row.miles).filter(value => Number.isFinite(value) && value >= 0))
  };
}

export function citySummaries(rows) {
  return [...groupBy(rows, row => row.city)].map(([city, sales]) => ({ city, ...saleSummary(sales) }));
}
