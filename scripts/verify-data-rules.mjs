import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  SALES_COLUMNS, campusKey, cityKey, daysOnMarket, formatDays, formatMetric, formatMiles,
  formatPercent, formatPrice, groupBy, hasValidAnnualTax, isValidPrice, listingKey, mean, median, parseSalesCsv,
  rankBy, rowsForQuestion, salePeriod, verifyDataset
} from "../src/dataRules.js";
import { highestMedianPrice } from "../src/questions/q1.js";
import { largestMeanMedianGap } from "../src/questions/q2.js";
import { compareMeanPriceRanks } from "../src/questions/q3.js";
import { compareCampusMedians } from "../src/questions/q4.js";
import { campusMedianDaysOnMarket } from "../src/questions/q5.js";
import { campusTaxBurden } from "../src/questions/q6.js";
import { bedroomChoices, medianPricesByBedrooms } from "../src/questions/q7.js";
import { cityDaysOnMarketByPrice, priceRangeSales } from "../src/questions/q8.js";
import { monthlyCitySales, monthlySalesIndex } from "../src/questions/q9.js";
import { campusDistanceByBudget, campusDistanceIndex } from "../src/questions/q10.js";

const csv = await readFile(new URL("../data/college_town_home_sales.csv", import.meta.url), "utf8");
const dataset = parseSalesCsv(csv);
const { rowCount, validPriceCount, universityCount, cityCount, validDomCount, negativeDomCount, columns } = verifyDataset(dataset);
assert.deepEqual([rowCount, validPriceCount, universityCount, cityCount, validDomCount], [35_442, 35_371, 11, 18, 28_042]);
assert.equal(negativeDomCount, 0);
assert.deepEqual(columns, SALES_COLUMNS);
assert.equal(new Set(dataset.rows.map(listingKey)).size, rowCount);
assert.equal(dataset.rows.filter(row => row.address_street === "456 E Beaver Ave" && cityKey(row) === "State College, PA").length, 10);

function csvLine(values) {
  return values.map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",");
}

const sharedAddress = {
  address_street: '10 "Main", St\nUnit A',
  zipcode: "01234",
  county_fips: "00123",
  parcel_number: "00008",
  university: "Exact Campus",
  city: "Town",
  list_date: "2025-03-08",
  contract_date: "2025-03-10",
  sale_date: "2025-04-02"
};
const records = [
  { ...sharedAddress, listing_id: "001", state: "IL", sale_price: 10_000 },
  { ...sharedAddress, listing_id: "002", state: "IL", sale_price: 5_000_000 },
  { ...sharedAddress, listing_id: "003", state: "IA", sale_price: 9_999 },
  { ...sharedAddress, listing_id: "004", state: "IA", sale_price: 5_000_001 }
];
const fixtureLines = records.map(record => csvLine(SALES_COLUMNS.map(column => record[column])));
const fixture = parseSalesCsv(["\uFEFF" + csvLine(SALES_COLUMNS), ...fixtureLines].join("\r\n")).rows;
assert.deepEqual(fixture.map(listingKey), ["001", "002", "003", "004"]);
assert.deepEqual(fixture.map(row => row.address_street), Array(4).fill(sharedAddress.address_street));
assert.deepEqual(fixture.map(isValidPrice), [true, true, false, false]);
assert.equal(isValidPrice({ sale_price: "10000" }), false);
assert.equal(isValidPrice({ sale_price: null }), false);
assert.equal(isValidPrice({ sale_price: Infinity }), false);
assert.equal(rowsForQuestion(fixture).length, 2);
assert.equal(rowsForQuestion(fixture, { allPrices: true }).length, 4);
assert.deepEqual([...groupBy(fixture, cityKey).keys()], ["Town, IL", "Town, IA"]);
assert.deepEqual([...groupBy(fixture, campusKey).keys()], ["Exact Campus"]);
assert.deepEqual([fixture[0].zipcode, fixture[0].county_fips, fixture[0].parcel_number], ["01234", "00123", "00008"]);
assert.throws(() => parseSalesCsv([csvLine(SALES_COLUMNS), fixtureLines[0], fixtureLines[0]].join("\n")), /duplicate listing_id/);
assert.throws(() => parseSalesCsv(SALES_COLUMNS.filter(column => column !== "tax_annual_amount").join(",")), /Unexpected CSV schema/);
assert.throws(() => parseSalesCsv(SALES_COLUMNS.join(",") + ",extra"), /Unexpected CSV schema/);
assert.throws(() => parseSalesCsv(SALES_COLUMNS.join(",") + "\na,b"), /Unexpected number of CSV fields/);

assert.equal(daysOnMarket(fixture[0]), 2);
assert.equal(daysOnMarket({ list_date: "2025-11-01", contract_date: "2025-11-03" }), 2);
assert.equal(daysOnMarket({ list_date: "2024-02-29", contract_date: "2024-02-29" }), 0);
assert.equal(daysOnMarket({ list_date: "2025-02-29", contract_date: "2025-03-02" }), null);
assert.equal(daysOnMarket({ list_date: "", contract_date: "2025-03-02" }), null);
assert.equal(daysOnMarket({ list_date: "2025-02-28", contract_date: "" }), null);
assert.deepEqual([fixture[0].sale_year, fixture[0].sale_month], [2025, 4]);
assert.deepEqual(salePeriod({ sale_date: "", contract_date: "2025-03-10" }), { sale_year: null, sale_month: null });
assert.deepEqual(salePeriod({ sale_date: "2024-02-30" }), { sale_year: null, sale_month: null });

const sample = [10, 1, 3, 4];
assert.equal(median(sample), 3.5);
assert.deepEqual(sample, [10, 1, 3, 4]);
assert.equal(mean([1, 2, 2]), 5 / 3);
assert.equal(median([]), null);
assert.equal(mean([]), null);
assert.equal(formatPrice(876_985.5), "$876,986");
assert.equal(formatMetric(1.83), "1.8");
assert.equal(formatDays(28), "28.0 days");
assert.equal(formatMiles(1.75), "1.8 miles");
assert.equal(formatPercent(0.145), "14.5%");

const items = [{ label: "A", value: 1 }, { label: "B", value: 5 }, { label: "C", value: 1 },
  { label: "D", value: 4.9999 }, { label: "E", value: null }];
const ranking = rankBy(items, item => item.value, { ascending: true });
assert.deepEqual(ranking.map(({ rank, items }) => [rank, items.map(item => item.label)]),
  [[1, ["A", "C"]], [3, ["D"]], [4, ["B"]]]);

const medianTie = highestMedianPrice([
  { city: "Town", state: "IL", sale_price: 10_000 },
  { city: "Town", state: "IL", sale_price: 40_000 },
  { city: "Town", state: "IA", sale_price: 25_000 },
  { city: "Town", state: "IA", sale_price: 5_000_001 },
  { city: "Other", state: "IA", sale_price: 0 }
]);
assert.deepEqual(medianTie.ranking[0].items.map(city => city.label), ["Town, IA", "Town, IL"]);
assert.deepEqual(medianTie.unranked.map(city => city.label), ["Other, IA"]);
assert.equal(medianTie.count, 3);

const gapTie = largestMeanMedianGap([
  ...[10_000, 10_000, 40_000].map(sale_price => ({ city: "First", state: "IL", sale_price })),
  ...[0, 20_000, 100_000].map(sale_price => ({ city: "Second", state: "IA", sale_price }))
]);
assert.equal(gapTie.count, 6);
assert.equal(gapTie.ranking[0].value.fraction, 1);
assert.deepEqual(gapTie.ranking[0].items.map(city => city.label), ["First, IL", "Second, IA"]);

const q1 = highestMedianPrice(dataset.rows);
const q2 = largestMeanMedianGap(dataset.rows);
assert.deepEqual(q1.ranking[0].items.map(({ label, median }) => [label, median]), [["Davis, CA", 889_000]]);
assert.deepEqual(q2.ranking[0].items.map(({ label, median }) => [label, median]), [["Athens, GA", 370_000]]);
assert.equal(formatPercent(q2.ranking[0].value.fraction), "32.8%");
assert.equal(q2.ranking.flatMap(({ items }) => items).length, 18);

const rankComparison = compareMeanPriceRanks([
  ...[100_000, 6_000_000, "not numeric"].map(sale_price => ({ city: "Alpha", state: "IL", sale_price })),
  ...[200_000, 280_000].map(sale_price => ({ city: "Beta", state: "IL", sale_price })),
  { city: "Beta", state: "IA", sale_price: 240_000 },
  { city: "Delta", state: "IA", sale_price: 0 }
]);
assert.deepEqual(rankComparison.cities.map(city => [city.label, city.unfiltered_rank, city.filtered_rank, city.rank_change]), [
  ["Alpha, IL", 1, 3, -2],
  ["Beta, IA", 2, 1, 1],
  ["Beta, IL", 2, 1, 1],
  ["Delta, IA", 4, null, null]
]);
assert.equal(rankComparison.cities[0].unfiltered_mean, 3_050_000);
assert.equal(rankComparison.cities[0].filtered_mean, 100_000);

const q3 = compareMeanPriceRanks(dataset.rows);
assert.equal(q3.cities.length, 18);
assert.deepEqual(q3.cities.filter(city => city.rank_change).map(city => [
  city.label, city.unfiltered_rank, city.filtered_rank, city.rank_change
]), [["Athens, GA", 9, 11, -2], ["Madison, WI", 10, 9, 1], ["State College, PA", 11, 10, 1]]);

const campusSales = [
  ["A", "2024-01-01", 10_000], ["A", "2024-12-31", 10_001], ["A", "2025-01-01", 20_001],
  ["A", "2024-01-02", 9_999], ["A", "2025-01-02", 5_000_001], ["A", "2023-12-31", 800_000],
  ["B", "2024-02-29", 25_000], ["B", "2025-02-28", 50_000],
  ["C", "2024-02-01", 100_000], ["C", "2025-02-01", 75_000],
  ["D", "2024-02-01", 100_000], ["D", "2025-02-29", 99_000],
  ["E", "2024-02-01", 5_000_000], ["E", "2025-02-01", 5_000_000]
].map(([university, sale_date, sale_price]) => {
  const row = { university, sale_date, sale_price, list_date: "2023-11-01" };
  return { ...row, ...salePeriod(row) };
});
const campusComparison = compareCampusMedians(campusSales);
assert.deepEqual(campusComparison.ranking.map(({ rank, items, value }) => [
  rank, items.map(campus => campus.label), value.fraction
]), [[1, ["A", "B"], 1], [3, ["E"], 0], [4, ["C"], -0.25]]);
assert.deepEqual(campusComparison.unranked.map(({ label, median_2025, pct_change }) =>
  [label, median_2025, pct_change]), [["D", null, null]]);
assert.equal(campusComparison.ranking[0].items[0].median_2024, 10_000.5);

const q4 = compareCampusMedians(dataset.rows);
assert.equal(q4.ranking.flatMap(({ items }) => items).length, 11);
assert.equal(q4.unranked.length, 0);
const leader = q4.ranking[0].items[0];
assert.deepEqual([leader.label, leader.median_2024, leader.median_2025, leader.pct_change],
  ["University of Illinois Urbana-Champaign", 245_000, 263_500, 18_500 / 245_000]);
assert.deepEqual(q4.ranking.filter(({ value }) => value.fraction < 0).flatMap(({ items }) => items.map(campus => [
  campus.label, campus.median_2024, campus.median_2025, campus.pct_change
])), [
  ["University of California, Davis", 900_000, 885_000, -15_000 / 900_000],
  ["The University of North Carolina at Chapel Hill", 745_000, 710_500, -34_500 / 745_000]
]);

const daysSales = [
  ["A", 10_000, "2025-03-09", "2025-03-09"],
  ["A", 5_000_000, "2025-03-08", "2025-03-11"],
  ["A", 400_000, "2025-03-08", "2025-03-07"],
  ["A", 400_000, "", "2025-03-10"],
  ["A", 400_000, "2025-02-29", "2025-03-01"],
  ["A", 5_000_001, "2025-03-08", "2025-03-08"],
  ["B", 400_000, "2025-03-08", "2025-03-09"],
  ["B", 400_000, "2025-03-08", "2025-03-10"],
  ["C", 400_000, "2025-03-08", "2025-03-20"],
  ["D", 9_999, "2025-03-08", "2025-03-08"]
].map(([university, sale_price, list_date, contract_date]) => ({
  university, sale_price, list_date, contract_date, sale_date: "2026-01-01"
}));
const campusDays = campusMedianDaysOnMarket(daysSales);
assert.equal(campusDays.count, 5);
assert.deepEqual(campusDays.ranking.map(({ value, items }) => [value, items.map(({ label, count }) => [label, count])]),
  [[12, [["C", 1]]], [1.5, [["A", 2], ["B", 2]]]]);
assert.deepEqual(campusDays.unranked, [{ label: "D", median: null, count: 0 }]);

const q5 = campusMedianDaysOnMarket(dataset.rows);
assert.equal(q5.count, 28_028);
assert.equal(q5.unranked.length, 0);
assert.equal(q5.ranking.flatMap(({ items }) => items).length, 11);
assert.equal(q5.ranking[0].value, 27);
assert.deepEqual(q5.ranking[0].items.map(({ label, count }) => [label, count]), [["University of Georgia", 2_278]]);
assert.equal(q5.ranking.at(-1).value, 7);
assert.deepEqual(q5.ranking.at(-1).items.map(({ label, count }) => [label, count]), [
  ["University of Illinois Urbana-Champaign", 2_868],
  ["University of Michigan", 2_448],
  ["University of Virginia", 2_049],
  ["University of Wisconsin-Madison", 4_628]
]);

assert.equal(hasValidAnnualTax({ sale_price: 10_003, tax_annual_amount: 1_000.3 }), false);
assert.equal(hasValidAnnualTax({ sale_price: 10_003, tax_annual_amount: 1_000.29 }), true);
assert.equal(hasValidAnnualTax({ sale_price: 10_003, tax_annual_amount: 1_000.31 }), false);
assert.equal(hasValidAnnualTax({ sale_price: 10_000, tax_annual_amount: NaN }), false);
assert.equal(hasValidAnnualTax({ sale_price: 10_000, tax_annual_amount: "100" }), false);

const taxSales = [
  ["A", 10_000, 100], ["A", 100_000, 2_000], ["A", 100_000, null],
  ["A", 100_000, 0], ["A", 100_000, -5], ["A", 100_000, 1_000_000_000],
  ["A", 9_999, 100], ["A", 5_000_001, 5_000],
  ["B", 110_000, 2_100], ["C", 5_000_000, 5_000], ["D", 10_003, 1_000.3]
].map(([university, sale_price, tax_annual_amount]) => ({ university, sale_price, tax_annual_amount }));
const taxComparison = campusTaxBurden(taxSales);
assert.equal(taxComparison.count, 4);
assert.deepEqual(taxComparison.ranking.map(({ rank, items }) => [
  rank, items.map(({ label, totalTax, totalPrice, count, tax_burden_pct }) =>
    [label, totalTax, totalPrice, count, tax_burden_pct])
]), [
  [1, [["A", 2_100, 110_000, 2, 2_100 / 110_000], ["B", 2_100, 110_000, 1, 2_100 / 110_000]]],
  [3, [["C", 5_000, 5_000_000, 1, 0.001]]]
]);
assert.equal(taxComparison.unranked[0].label, "D");
assert.equal(taxComparison.unranked[0].tax_burden_pct, null);
const decimalTie = campusTaxBurden([
  ["A", 10_000, 0.1], ["A", 10_000, 0.2], ["B", 20_000, 0.3]
].map(([university, sale_price, tax_annual_amount]) => ({ university, sale_price, tax_annual_amount })));
assert.deepEqual(decimalTie.ranking.map(({ items }) => items.map(({ label, totalTax }) => [label, totalTax])),
  [[["A", 0.3], ["B", 0.3]]]);

const q6 = campusTaxBurden(dataset.rows);
assert.equal(q6.count, 34_683);
assert.equal(q6.unranked.length, 0);
assert.equal(q6.ranking.flatMap(({ items }) => items).length, 11);
const taxExtrema = [q6.ranking[0], q6.ranking.at(-1)].map(({ items: [campus] }) =>
  [campus.label, campus.totalTax, campus.totalPrice, campus.count, formatPercent(campus.tax_burden_pct)]);
assert.deepEqual(taxExtrema, [
  ["University of Illinois Urbana-Champaign", 19_456_633, 1_008_225_786, 3_636, "1.9%"],
  ["Purdue University", 8_969_536, 1_423_523_850, 4_405, "0.6%"]
]);

const bedroomSales = [
  ["Town", "IL", 3, 10_000], ["Town", "IL", 3, 20_000], ["Town", "IL", 4, 500_000],
  ["Town", "IA", 3, 15_000], ["Town", "IA", 3, 9_999], ["Town", "IA", 3.5, 20_000],
  ["Other", "IA", 7, 5_000_001], ["Other", "IA", 4, 5_000_000]
].map(([city, state, beds, sale_price]) => ({ city, state, beds, sale_price }));
assert.deepEqual(bedroomChoices(bedroomSales), { choices: [3, 4, 7], defaultBedrooms: 3 });
assert.deepEqual(bedroomChoices([{ beds: null }]), { choices: [], defaultBedrooms: undefined });
const bedroomComparison = medianPricesByBedrooms(bedroomSales, 3);
assert.equal(bedroomComparison.count, 3);
assert.deepEqual(bedroomComparison.ranking[0].items, [
  { label: "Town, IA", median: 15_000, count: 1 },
  { label: "Town, IL", median: 15_000, count: 2 }
]);
assert.deepEqual(bedroomComparison.unranked, [{ label: "Other, IA", median: null, count: 0 }]);
const bedroomEmpty = medianPricesByBedrooms(bedroomSales, 7);
assert.equal(bedroomEmpty.count, 0);
assert.deepEqual(bedroomEmpty.ranking, []);
assert.equal(bedroomEmpty.unranked.length, 3);
assert.equal(medianPricesByBedrooms(bedroomSales, 4).ranking.at(-1).value, 5_000_000);
assert.equal(medianPricesByBedrooms(bedroomSales, 3.5).count, 0);

assert.deepEqual(bedroomChoices(dataset.rows), {
  choices: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 30, 31, 34],
  defaultBedrooms: 3
});
const q7 = medianPricesByBedrooms(dataset.rows, 3);
assert.equal(q7.count, 17_028);
assert.deepEqual(q7.ranking[0].items, [{ label: "Champaign, IL", median: 215_000, count: 1_106 }]);
assert.equal(q7.ranking.flatMap(({ items }) => items).length, 18);
assert.equal(medianPricesByBedrooms(dataset.rows, 34).unranked.length, 17);

const priceRangeFixture = [
  ["Town", "IL", 200_000, "2025-03-08", "2025-03-08"],
  ["Town", "IL", 249_999, "2025-03-08", "2025-03-11"],
  ["Town", "IA", 250_000, "2025-03-08", "2025-03-09"],
  ["Town", "IA", 250_000, "2025-03-08", "2025-03-10"],
  ["Town", "IL", 199_999, "2025-03-08", "2025-03-20"],
  ["Town", "IL", 250_001, "2025-03-08", "2025-03-20"],
  ["Town", "IL", 201_000, "2025-03-08", "2025-03-07"],
  ["Town", "IA", 201_000, "", "2025-03-08"],
  ["Town", "IA", 5_000_001, "2025-03-08", "2025-03-09"]
].map(([city, state, sale_price, list_date, contract_date]) => ({ city, state, sale_price, list_date, contract_date }));
const eligiblePriceRangeFixture = priceRangeSales(priceRangeFixture);
const exactRange = cityDaysOnMarketByPrice(eligiblePriceRangeFixture, 200_000, 250_000);
assert.equal(exactRange.count, 4);
assert.equal(exactRange.ranking[0].value, 1.5);
assert.deepEqual(exactRange.ranking[0].items, [
  { label: "Town, IA", median: 1.5, count: 2 },
  { label: "Town, IL", median: 1.5, count: 2 }
]);
assert.equal(cityDaysOnMarketByPrice(eligiblePriceRangeFixture, 250_000, 250_000).count, 2);
assert.equal(cityDaysOnMarketByPrice(eligiblePriceRangeFixture, 202_000, 202_000).ranking.length, 0);
assert.equal(cityDaysOnMarketByPrice(eligiblePriceRangeFixture, 5_000_001, 5_000_001).count, 0);

const q8 = cityDaysOnMarketByPrice(priceRangeSales(dataset.rows), 200_000, 500_000);
assert.equal(q8.count, 15_898);
assert.equal(q8.ranking.flatMap(({ items }) => items).length, 17);
assert.deepEqual(q8.unranked, [{ label: "Pittsboro, NC", median: null, count: 0 }]);
assert.deepEqual(q8.ranking[0].items, [
  { label: "Champaign, IL", median: 6, count: 1_051 },
  { label: "Madison, WI", median: 6, count: 2_863 }
]);

const monthlyFixture = [
  ["Town", "IL", "2025-01-02", 0], ["Town", "IL", "2025-01-31", 5_000_001],
  ["Town", "IL", "2025-03-01", null], ["Town", "IL", "2025-03-31", 100_000],
  ["Town", "IL", "2025-02-29", 95_000], ["Town", "IL", "", 100_000],
  ["Town", "IL", "2024-02-29", 9_999], ["Town", "IA", "2025-12-31", 100_000]
].map(([city, state, sale_date, sale_price]) => ({
  city, state, sale_date, sale_price, address_street: "1 Main Street", contract_date: "2025-02-01"
}));
const monthlyIndex = monthlySalesIndex(monthlyFixture);
assert.deepEqual(monthlyIndex.cities, ["Town, IA", "Town, IL"]);
assert.deepEqual(monthlyIndex.years, [2025, 2024]);
assert.equal(monthlyIndex.defaultCity, "Town, IL");
assert.equal(monthlyIndex.defaultYear, 2025);
const monthly = monthlyCitySales(monthlyIndex, "Town, IL", 2025);
assert.deepEqual(monthly.bars.map(({ count }) => count), [2, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
assert.deepEqual(monthly.peaks, ["January", "March"]);
assert.equal(monthly.peakCount, 2);
assert.equal(monthly.total, 4);
assert.equal(monthlyCitySales(monthlyIndex, "Town, IL", 2024).bars[1].count, 1);
const emptyYear = monthlyCitySales(monthlyIndex, "Town, IA", 2024);
assert.deepEqual(emptyYear.bars.map(({ count }) => count), Array(12).fill(0));
assert.deepEqual(emptyYear.peaks, []);
assert.equal(emptyYear.total, 0);

const q9 = monthlySalesIndex(dataset.rows);
assert.equal(q9.cities.length, 18);
assert.deepEqual(q9.years, [2026, 2025, 2024, 2023]);
assert.equal(q9.defaultYear, 2025);
assert.equal(q9.defaultCity, "Gainesville, FL");
const coveredSales = q9.cities.flatMap(city => q9.years.map(year => monthlyCitySales(q9, city, year)))
  .reduce((sum, cityYear) => sum + cityYear.total, 0);
assert.equal(coveredSales, 35_436);
const defaultMonthly = monthlyCitySales(q9, q9.defaultCity, q9.defaultYear);
assert.equal(defaultMonthly.total, 1_918);
assert.equal(defaultMonthly.peakCount, 223);
assert.deepEqual(defaultMonthly.peaks, ["June"]);
assert.deepEqual(monthlyCitySales(q9, "Davis, CA", 2025).peaks, ["April", "June"]);

const distanceFixture = [
  ["Campus A", 10_000, 3, 1.8], ["Campus A", 400_000, 4, 1.9],
  ["Campus A", 400_001, 4, 0.1], ["Campus A", 399_999, 2, 8],
  ["Campus A", 9_999, 4, 0.3], ["Campus A", 5_000_000, 3, 2],
  ["Campus A", 5_000_001, 4, 0.4], ["Campus A", 400_000, 4, null],
  ["Campus A", 400_000, 4, -3], ["Campus A", 400_000, 4, Infinity],
  ["Campus A", 400_000, 4, "2.8"], ["Campus A", 400_000, null, 5],
  ["Campus B", 100_000, 3, 4]
].map(([university, sale_price, beds, miles_to_campus]) => ({ university, sale_price, beds, miles_to_campus }));
const distanceIndex = campusDistanceIndex(distanceFixture);
assert.deepEqual(distanceIndex.campuses, ["Campus A", "Campus B"]);
assert.equal(distanceIndex.defaultCampus, "Campus A");
const atBudget = campusDistanceByBudget(distanceIndex, "Campus A", 400_000, 3);
assert.equal(atBudget.count, 2);
assert.equal(atBudget.median, (1.8 + 1.9) / 2);
assert.deepEqual(atBudget.bins.map(({ count }) => count), [2, 0, 0, 0]);
assert.equal(campusDistanceByBudget(distanceIndex, "Campus A", 400_000, 4).count, 1);
assert.deepEqual(campusDistanceByBudget(distanceIndex, "Campus A", 5_000_000, 3).bins.map(({ count }) => count), [3, 1, 0, 0]);
assert.deepEqual(campusDistanceByBudget(distanceIndex, "Campus A", 5_000_000, 2).bins.map(({ count }) => count), [3, 1, 0, 1]);
assert.equal(campusDistanceByBudget(distanceIndex, "Campus A", 400_000, 5).median, null);

const q10 = campusDistanceIndex(dataset.rows);
assert.equal(q10.campuses.length, 11);
assert.equal(q10.binCount, 8);
assert.equal(q10.defaultCampus, "Purdue University");
const defaultDistance = campusDistanceByBudget(q10, q10.defaultCampus, 400_000, 3);
assert.equal(defaultDistance.count, 3_169);
assert.equal(defaultDistance.median, 3.8);
assert.equal(defaultDistance.bins.reduce((sum, bin) => sum + bin.count, 0), defaultDistance.count);

console.info("Verified scopes, CSV schema, row keys, dates, grouping, medians, means, exact ties, formatting, and answers for Q1–Q10.");
