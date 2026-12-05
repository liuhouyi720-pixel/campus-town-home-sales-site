"""Compare the report modules with an independent calculation from the raw CSV."""

import calendar
import csv
import json
import math
import subprocess
from collections import Counter, defaultdict
from datetime import date
from decimal import Decimal
from fractions import Fraction
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parents[1]
CSV = ROOT / "data/college_town_home_sales.csv"
RANGES = [(200_000, 500_000), (200_000, 200_000), (10_000, 5_000_000), (10_101, 10_101), (235_123, 429_999)]
BUDGETS = [(400_000, 3), (600_000, 5), (399_999, 2), (5_000_000, 1), (10_000, 34)]


def parse_date(value):
    return date.fromisoformat(value) if value else None


def audit_rows():
    with CSV.open(newline="", encoding="utf-8-sig") as source:
        reader = csv.DictReader(source)
        rows = []
        for raw in reader:
            listed, contracted, sold = map(parse_date, [raw["list_date"], raw["contract_date"], raw["sale_date"]])
            rows.append({
                **raw, "place": f'{raw["city"]}, {raw["state"]}', "price": int(raw["sale_price"]), "beds": int(raw["beds"]),
                "tax": Decimal(raw["tax_annual_amount"]) if raw["tax_annual_amount"] else None,
                "distance": Decimal(raw["miles_to_campus"]), "sold": sold,
                "days": (contracted - listed).days if contracted and listed else None
            })
        return reader.fieldnames, rows


def group(rows, key):
    groups = defaultdict(list)
    for row in rows:
        groups[row[key]].append(row)
    return groups


def ranked(records, column, *, ascending=False):
    values = [values[column] for values in records.values() if values[column] is not None]
    return {label: ([None] if row[column] is None else [
        1 + sum(value < row[column] if ascending else value > row[column] for value in values)
    ]) + row for label, row in records.items()}


def medians(rows, labels, key, value, *, ascending=False):
    buckets = group(rows, key)
    return ranked({label: [
        median(row[value] for row in buckets[label]) if buckets[label] else None, len(buckets[label])
    ] for label in labels}, 0, ascending=ascending)


def independent():
    columns, rows = audit_rows()
    valid = [row for row in rows if 10_000 <= row["price"] <= 5_000_000]
    dates = [row for row in rows if row["days"] is not None]
    valid_dates = [row for row in valid if row["days"] is not None and row["days"] >= 0]
    cities = sorted({row["place"] for row in rows})
    campuses = sorted({row["university"] for row in rows})
    beds = sorted({row["beds"] for row in rows})
    years = sorted({row["sold"].year for row in rows if row["sold"]}, reverse=True)
    assert len({row["listing_id"] for row in rows}) == len(rows) == 35_442
    assert len(campuses) == 11 and len(cities) == 18 and len(dates) == 28_042 and len(valid) == 35_371
    assert sum(row["address_street"] == "456 E Beaver Ave" and row["place"] == "State College, PA" for row in rows) == 10

    q1 = medians(valid, cities, "place", "price")
    q2 = {}
    for city, sales in group(rows, "place").items():
        prices = sorted(row["price"] for row in sales)
        middle = Fraction(median(prices))
        average = Fraction(sum(prices), len(prices))
        q2[city] = [middle, average, (average - middle) / middle, len(prices), prices[-1],
                    Fraction(sum(prices[:-1]), len(prices) - 1), median(prices[:-1])]
    q2 = ranked(q2, 2)

    def mean_ranking(sales):
        return ranked({name: [Fraction(sum(row["price"] for row in group_rows), len(group_rows))]
                       for name, group_rows in group(sales, "place").items()}, 0)

    no_rule, clean = mean_ranking(rows), mean_ranking(valid)
    q3 = {city: [*no_rule[city], *clean[city], no_rule[city][0] - clean[city][0]] for city in cities}

    q4 = {}
    for campus, sales in group(valid, "university").items():
        prior, current = [Fraction(median(row["price"] for row in sales if row["sold"] and row["sold"].year == year))
                          for year in (2024, 2025)]
        q4[campus] = [prior, current, current - prior, (current - prior) / prior]
    q4 = ranked(q4, 3)
    q5 = medians(valid_dates, campuses, "university", "days")

    q6 = {}
    taxable = [row for row in valid if row["tax"] is not None and 0 < row["tax"] < Decimal(row["price"]) / 10]
    for campus, sales in group(taxable, "university").items():
        tax = sum(row["tax"] for row in sales)
        price = sum(row["price"] for row in sales)
        q6[campus] = [tax, price, Fraction(tax) / price, len(sales)]
    q6 = ranked(q6, 2)

    q7 = {str(number): medians([row for row in valid if row["beds"] == number], cities, "place", "price", ascending=True)
          for number in beds}
    q8 = [medians([row for row in valid_dates if low <= row["price"] <= high], cities, "place", "days", ascending=True)
          for low, high in RANGES]
    monthly = Counter((row["place"], row["sold"].year, row["sold"].month) for row in rows if row["sold"])
    q9 = {}
    for city in cities:
        for year in years:
            counts = [monthly[city, year, month] for month in range(1, 13)]
            highest = max(counts)
            q9[f"{city}|{year}"] = [counts, sum(counts), highest,
                                    [calendar.month_name[i] for i, n in enumerate(counts, 1) if n == highest and highest]]
    q10 = []
    bins = math.ceil(max(row["distance"] for row in valid) / 2)
    for campus in campuses:
        for budget, bedrooms in BUDGETS:
            matches = [row["distance"] for row in valid if row["university"] == campus
                       and row["price"] <= budget and row["beds"] >= bedrooms and row["distance"] >= 0]
            frequencies = Counter(min(bins - 1, int(miles // 2)) for miles in matches)
            q10.append([campus, budget, bedrooms, len(matches), median(matches) if matches else None,
                        [frequencies[i] for i in range(bins)]])
    coverage = [len(rows), len(valid), len(campuses), len(cities), len(dates),
                sum(row["days"] < 0 for row in dates), columns, sum(monthly.values())]
    return dict(coverage=coverage, q1=q1, q2=q2, q3=q3, q4=q4, q5=q5, q6=q6, q7=q7, q8=q8, q9=q9, q10=q10)


def application():
    script = f"""
import {{ readFileSync }} from "node:fs";
import {{ parseSalesCsv, verifyDataset }} from "./src/dataRules.js";
import {{ highestMedianPrice }} from "./src/questions/q1.js";
import {{ largestMeanMedianGap }} from "./src/questions/q2.js";
import {{ compareMeanPriceRanks }} from "./src/questions/q3.js";
import {{ compareCampusMedians }} from "./src/questions/q4.js";
import {{ campusMedianDaysOnMarket }} from "./src/questions/q5.js";
import {{ campusTaxBurden }} from "./src/questions/q6.js";
import {{ bedroomChoices, medianPricesByBedrooms }} from "./src/questions/q7.js";
import {{ priceRangeSales, cityDaysOnMarketByPrice }} from "./src/questions/q8.js";
import {{ monthlySalesIndex, monthlyCitySales }} from "./src/questions/q9.js";
import {{ campusDistanceIndex, campusDistanceByBudget }} from "./src/questions/q10.js";

const dataset = parseSalesCsv(readFileSync("data/college_town_home_sales.csv", "utf8"));
const {{ rows }} = dataset;
console.info = () => {{}};
const c = verifyDataset(dataset);
const result = (groups, values) => Object.fromEntries([
  ...groups.ranking.flatMap(({{ rank, items }}) => items.map(row => [row.label, [rank, ...values(row)]])),
  ...(groups.unranked ?? []).map(row => [row.label, [null, ...values(row)]])
]);
const med = ({{ median, count }}) => [median, count];
const q1 = result(highestMedianPrice(rows), med);
const q2 = result(largestMeanMedianGap(rows), r =>
  [r.median, r.mean, r.gap?.fraction ?? null, r.count, r.highPrice, r.meanWithoutHigh, r.medianWithoutHigh]);
const q3 = Object.fromEntries(compareMeanPriceRanks(rows).cities.map(r =>
  [r.label, [r.unfiltered_rank, r.unfiltered_mean, r.filtered_rank, r.filtered_mean, r.rank_change]]));
const q4 = result(compareCampusMedians(rows), r => [r.median_2024, r.median_2025, r.difference, r.pct_change]);
const q5 = result(campusMedianDaysOnMarket(rows), med);
const q6 = result(campusTaxBurden(rows), r => [r.totalTax, r.totalPrice, r.tax_burden_pct, r.count]);
const q7 = Object.fromEntries(bedroomChoices(rows).choices.map(n => [n, result(medianPricesByBedrooms(rows, n), med)]));
const prices = priceRangeSales(rows);
const q8 = {json.dumps(RANGES)}.map(([low, high]) => result(cityDaysOnMarketByPrice(prices, low, high), med));
const months = monthlySalesIndex(rows);
const q9 = Object.fromEntries(months.cities.flatMap(city => months.years.map(year => {{
  const m = monthlyCitySales(months, city, year);
  return [city + "|" + year, [m.bars.map(bar => bar.count), m.total, m.peakCount, m.peaks]];
}})));
const distances = campusDistanceIndex(rows);
const q10 = distances.campuses.flatMap(campus => {json.dumps(BUDGETS)}.map(([budget, beds]) => {{
  const d = campusDistanceByBudget(distances, campus, budget, beds);
  return [campus, budget, beds, d.count, d.median, d.bins.map(bin => bin.count)];
}}));
const coverage = [c.rowCount, c.validPriceCount, c.universityCount, c.cityCount, c.validDomCount,
  c.negativeDomCount, c.columns, Object.values(q9).reduce((sum, value) => sum + value[1], 0)];
console.log(JSON.stringify({{ coverage, q1, q2, q3, q4, q5, q6, q7, q8, q9, q10 }}));
"""
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", script], cwd=ROOT, text=True))


def compare(actual, expected, path=""):
    if isinstance(expected, dict):
        assert actual.keys() == expected.keys(), path
        for key, value in expected.items():
            compare(actual[key], value, f"{path}/{key}")
    elif isinstance(expected, list):
        assert len(actual) == len(expected), path
        for index, value in enumerate(expected):
            compare(actual[index], value, f"{path}/{index}")
    elif isinstance(expected, (Fraction, Decimal, float)):
        assert math.isclose(actual, float(expected), rel_tol=1e-14, abs_tol=1e-14), (path, actual, expected)
    else:
        assert actual == expected, (path, actual, expected)


def show_answers(results):
    def top(question):
        return [(name, row[1:]) for name, row in results[question].items() if row[0] == 1]

    for question in ("q1", "q2"):
        print(question.upper(), top(question))
    print("Q3", {city: (row[0], row[2], row[4]) for city, row in results["q3"].items() if row[4]})
    print("Q4", top("q4"), "decreases", [(campus, row[1:]) for campus, row in results["q4"].items() if row[4] < 0])
    for question in ("q5", "q6"):
        bottom = max(row[0] for row in results[question].values())
        print(question.upper(), top(question), "lowest", [(campus, row[1:]) for campus, row in results[question].items() if row[0] == bottom])
    print("Q7 (3 bedrooms)", [(city, row[1:]) for city, row in results["q7"]["3"].items() if row[0] == 1])
    print("Q8 ($200,000–$500,000)", [(city, row[1:]) for city, row in results["q8"][0].items() if row[0] == 1])
    print("Q9 (Gainesville, FL, 2025)", results["q9"]["Gainesville, FL|2025"])
    print("Q10", next(row for row in results["q10"] if row[:3] == ["Purdue University", 400_000, 3]))


if __name__ == "__main__":
    expected = independent()
    compare(application(), expected)
    print("PASS: raw CSV matches Q1–Q10 at calculation precision.")
    print("Coverage:", expected["coverage"][:6], "columns:", len(expected["coverage"][6]), "dated sales:", expected["coverage"][7])
    show_answers(expected)
