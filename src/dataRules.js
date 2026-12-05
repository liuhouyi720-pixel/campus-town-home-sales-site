export const MIN_SALE_PRICE = 10_000;
export const MAX_SALE_PRICE = 5_000_000;

// Version 1.0 of the source CSV. Keep identifiers as text.
export const SALES_COLUMNS = Object.freeze([
  "listing_id", "address_street", "city", "state", "zipcode", "county", "county_fips",
  "parcel_number", "latitude", "longitude", "university", "miles_to_campus",
  "list_date", "contract_date", "sale_date", "sale_price", "home_type", "beds", "baths",
  "living_area_sqft", "lot_size_sqft", "year_built", "stories", "has_basement", "has_garage",
  "garage_spaces", "has_cooling", "has_heating", "has_fireplace", "architectural_style",
  "roof_type", "tax_annual_amount", "tax_assessed_value", "school_district"
]);

const numericColumns = new Set([
  "latitude", "longitude", "miles_to_campus", "sale_price", "beds", "baths",
  "living_area_sqft", "lot_size_sqft", "year_built", "stories", "has_basement", "has_garage",
  "garage_spaces", "has_cooling", "has_heating", "has_fireplace", "tax_annual_amount",
  "tax_assessed_value"
]);

const expectedCounts = Object.freeze({
  rowCount: 35_442,
  validPriceCount: 35_371,
  universityCount: 11,
  cityCount: 18,
  validDomCount: 28_042
});

const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const signedPrice = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0, signDisplay: "exceptZero" });
const decimal = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const signedPercent = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" });
const taxPercent = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const hundredths = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatCount = value => integer.format(value);
export const formatPrice = value => price.format(value);
export const formatSignedPrice = value => signedPrice.format(value);
export const formatMetric = value => decimal.format(value);
export const formatPercent = fraction => percent.format(fraction);
export const formatSignedPercent = fraction => signedPercent.format(fraction);
export const formatTaxBurden = fraction => taxPercent.format(fraction);
export const formatDays = value => `${formatMetric(value)} days`;
export const formatMiles = value => `${formatMetric(value)} miles`;
export const formatMedianMiles = value => `${hundredths.format(value)} miles`;

export const listingKey = row => row.listing_id;
export const cityKey = row => `${row.city}, ${row.state}`;
export const campusKey = row => row.university;

export function isValidPrice(row) {
  const { sale_price: value } = row;
  return Number.isFinite(value) && value >= MIN_SALE_PRICE && value <= MAX_SALE_PRICE;
}

export function hasValidAnnualTax({ sale_price, tax_annual_amount }) {
  // Dividing the sale price avoids rounding the threshold upward at exactly 10%.
  return Number.isFinite(tax_annual_amount) && tax_annual_amount > 0 && tax_annual_amount < sale_price / 10;
}

// Static questions pass the full dataset here. An explicit override selects all rows.
export function rowsForQuestion(rows, { allPrices = false } = {}) {
  return allPrices ? rows : rows.filter(isValidPrice);
}

export function groupBy(rows, keyFor) {
  const groups = new Map();
  for (const row of rows) {
    const key = keyFor(row);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return groups;
}

function dateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

export function daysOnMarket(row) {
  const listed = dateOnly(row.list_date);
  const contracted = dateOnly(row.contract_date);
  return listed && contracted ? (contracted - listed) / 86_400_000 : null;
}

export function eligibleDaysOnMarket(row) {
  const days = daysOnMarket(row);
  return Number.isFinite(days) && days >= 0 ? days : null;
}

export function salePeriod(row) {
  const sold = dateOnly(row.sale_date);
  return { sale_year: sold ? sold.getUTCFullYear() : null, sale_month: sold ? sold.getUTCMonth() + 1 : null };
}

export function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function mean(values) {
  return meanRatio(values)?.fraction ?? null;
}

export function meanRatio(values) {
  if (!values.length) return null;
  const numerator = values.reduce((sum, value) => sum + value, 0);
  const denominator = values.length;
  return { numerator, denominator, fraction: numerator / denominator };
}

// Add decimal currency amounts in integer units so rounding cannot split a tie.
export function sumDecimalAmounts(values) {
  let total = 0n;
  let places = 0;
  for (const value of values) {
    const [coefficient, exponent = "0"] = String(value).split("e");
    const valuePlaces = (coefficient.split(".")[1]?.length ?? 0) - Number(exponent);
    const units = BigInt(coefficient.replace(".", ""));
    if (valuePlaces > places) {
      total *= 10n ** BigInt(valuePlaces - places);
      places = valuePlaces;
    }
    total += units * 10n ** BigInt(places - valuePlaces);
  }
  return { units: total, scale: 10n ** BigInt(places), value: Number(`${total}e-${places}`) };
}

// Sale prices are integer dollars. Scaling the median by two preserves half dollars.
// Use the ratio for comparisons so mathematically equal gaps share a rank.
export function meanMedianGap(prices, medianPrice) {
  if (medianPrice === null || medianPrice === 0) return null;
  const total = prices.reduce((sum, value) => sum + BigInt(value), 0n);
  const center = BigInt(prices.length) * BigInt(medianPrice * 2);
  const difference = total * 2n - center;
  return {
    numerator: center < 0n ? -difference : difference,
    denominator: center < 0n ? -center : center,
    fraction: Number(difference) / Number(center)
  };
}

export function compareRatios(a, b) {
  const integerRatios = Number.isSafeInteger(a.numerator) && Number.isSafeInteger(b.numerator);
  const delta = integerRatios
    ? BigInt(a.numerator) * BigInt(b.denominator) - BigInt(b.numerator) * BigInt(a.denominator)
    : a.numerator * b.denominator - b.numerator * a.denominator;
  return delta < 0 ? -1 : Number(delta > 0);
}

export function rankBy(items, valueFor, { ascending = false, compare = (a, b) => a - b } = {}) {
  const direction = ascending ? 1 : -1;
  const entries = items.map(item => ({ item, value: valueFor(item) }))
    .filter(({ value }) => value != null && (typeof value !== "number" || Number.isFinite(value)))
    .sort((a, b) => direction * compare(a.value, b.value));

  const ranks = [];
  for (const [index, { item, value }] of entries.entries()) {
    const previous = ranks.at(-1);
    if (previous && compare(previous.value, value) === 0) {
      previous.items.push(item);
    } else {
      ranks.push({ rank: index + 1, value, items: [item] });
    }
  }
  return ranks;
}

export function rankCityMedians(rows, eligibleRows, { ascending = false } = {}) {
  const eligibleByCity = groupBy(eligibleRows, cityKey);
  const cities = [...new Set(rows.map(cityKey))].sort().map(label => {
    const sales = eligibleByCity.get(label) ?? [];
    return { label, median: median(sales.map(row => row.sale_price)), count: sales.length };
  });

  return {
    count: eligibleRows.length,
    ranking: rankBy(cities, city => city.median, { ascending }),
    unranked: cities.filter(city => city.median === null)
  };
}

function* csvRows(csv) {
  const text = csv.replace(/^\uFEFF/, "");
  const fieldPattern = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n?|\n|$)/y;
  let row = [];

  while (fieldPattern.lastIndex < text.length) {
    const field = fieldPattern.exec(text);
    if (!field) throw new Error("Malformed CSV field.");

    row.push(field[1] === undefined ? field[2] : field[1].replaceAll('""', '"'));
    if (field[3] !== ",") {
      yield row;
      row = [];
    }
  }

  if (row.length) yield [...row, ""];
}

function assertSchema(columns) {
  const actual = new Set(columns);
  const missing = SALES_COLUMNS.filter(column => !actual.has(column));
  const unexpected = [...actual].filter(column => !SALES_COLUMNS.includes(column));
  if (missing.length || unexpected.length || actual.size !== columns.length) {
    throw new Error(`Unexpected CSV schema. Expected ${SALES_COLUMNS.join(", ")}. Received ${columns.join(", ")}.`);
  }
}

export function parseSalesCsv(csv) {
  const records = csvRows(csv);
  const { value: columns = [] } = records.next();
  assertSchema(columns);

  const rows = [];
  const keys = new Set();
  for (const record of records) {
    if (record.length === 1 && record[0] === "") continue;
    if (record.length !== columns.length) throw new Error("Unexpected number of CSV fields.");

    const row = Object.fromEntries(columns.map((column, index) => {
      const value = record[index];
      if (!numericColumns.has(column)) return [column, value];
      if (value.trim() === "") return [column, null];
      const number = Number(value);
      if (!Number.isFinite(number)) throw new Error(`Invalid number in ${column}.`);
      return [column, number];
    }));

    const key = listingKey(row);
    if (!key.trim() || keys.has(key)) throw new Error(`Missing or duplicate listing_id: ${key}`);
    if (!row.city.trim() || !row.state.trim() || !campusKey(row).trim() || !Number.isSafeInteger(row.sale_price)) {
      throw new Error(`Invalid city, state, university, or sale_price for listing ${key}.`);
    }

    keys.add(key);
    // A repeated street address can describe a separate sale or unit.
    rows.push({ ...row, ...salePeriod(row) });
  }
  return { columns, rows };
}

export function verifyDataset({ columns, rows }) {
  assertSchema(columns);
  const observedDays = rows.map(daysOnMarket).filter(Number.isFinite);
  const stats = {
    rowCount: rows.length,
    validPriceCount: rowsForQuestion(rows).length,
    universityCount: new Set(rows.map(campusKey)).size,
    cityCount: new Set(rows.map(cityKey)).size,
    validDomCount: observedDays.length,
    negativeDomCount: observedDays.filter(days => days < 0).length,
    columns: [...columns]
  };

  console.info("College-town home sales data verification", stats);
  const mismatches = Object.entries(expectedCounts).filter(([key, expected]) => stats[key] !== expected);
  if (mismatches.length) {
    const details = mismatches.map(([key, expected]) => `${key} expected ${expected}, received ${stats[key]}`);
    throw new Error(`CSV verification failed. ${details.join("; ")}.`);
  }
  return stats;
}
