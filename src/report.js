import { renderRankedBarChart } from "./campusBarChart.js?v=9";
import { showCampusCredits, updateQuestionCampus } from "./campusScenes.js?v=10";
import { resetChartTooltip } from "./chartTooltip.js?v=9";
import { formatCount, formatDays, formatMiles, formatPercent, formatPrice, formatSignedPercent, MAX_SALE_PRICE, MIN_SALE_PRICE, parseSalesCsv, verifyDataset } from "./dataRules.js?v=6";
import { renderDistanceHistogram } from "./distanceHistogram.js?v=12";
import { renderMedianChangeChart } from "./divergingChart.js?v=9";
import { setupExploration } from "./exploration.js?v=13";
import { renderSalesColumns } from "./monthlySalesChart.js?v=9";
import { priceChartScale, renderPriceChart } from "./priceChart.js?v=9";
import { setupBudgetControl, setupPriceRangeControl } from "./priceRangeControl.js?v=6";
import { formatRankChange, renderRankChart } from "./rankChart.js?v=9";
import { highestMedianPrice } from "./questions/q1.js?v=2";
import { largestMeanMedianGap } from "./questions/q2.js";
import { compareMeanPriceRanks } from "./questions/q3.js";
import { compareCampusMedians } from "./questions/q4.js";
import { campusMedianDaysOnMarket } from "./questions/q5.js?v=3";
import { campusTaxBurden } from "./questions/q6.js";
import { bedroomChoices, medianPricesByBedrooms } from "./questions/q7.js?v=2";
import { cityDaysOnMarketByPrice, priceRangeSales } from "./questions/q8.js?v=6";
import { monthlyCitySales, monthlySalesIndex } from "./questions/q9.js";
import { campusDistanceByBudget, campusDistanceIndex, DEFAULT_BUDGET, DEFAULT_MIN_BEDROOMS } from "./questions/q10.js";

const names = new Intl.ListFormat("en-US", { style: "long", type: "conjunction" });

function otherTies(ranking, { firstRank = 2 } = {}) {
  return ranking.filter(({ rank, items }) => rank >= firstRank && items.length > 1)
    .map(({ rank, items }) => ` ${names.format(items.map(item => item.label))} tie for rank ${rank}.`).join("");
}

function renderMedianAnswer({ count, ranking }) {
  const leaders = ranking[0]?.items ?? [];
  let answer = "The dataset has no sales within the valid price range.";
  if (leaders.length === 1) {
    answer = `${leaders[0].label} has the highest median sale price at ${formatPrice(leaders[0].median)}.`;
  } else if (leaders.length > 1) {
    answer = `${names.format(leaders.map(city => city.label))} tie for the highest median sale price at ${formatPrice(leaders[0].median)}.`;
  }

  document.getElementById("median-answer").textContent = answer + otherTies(ranking);
  document.getElementById("median-rule").textContent =
    `Includes ${formatCount(count)} sales from ${formatPrice(MIN_SALE_PRICE)} to ${formatPrice(MAX_SALE_PRICE)}, inclusive.`;
}

function renderGapAnswer({ count, ranking }) {
  document.getElementById("gap-rule").textContent =
    `Uses all ${formatCount(count)} sales with no price filter. The percentage gap is (mean − median) ÷ median × 100.`;

  const answer = document.getElementById("gap-answer");
  const explanation = document.getElementById("gap-explanation");
  const leaders = ranking[0]?.items ?? [];
  if (!leaders.length || leaders[0].gap.numerator <= 0n) {
    answer.textContent = "No city with a defined percentage gap has a mean above its median." + otherTies(ranking, { firstRank: 1 });
    explanation.replaceChildren();
    return false;
  }

  if (leaders.length === 1) {
    const city = leaders[0];
    answer.textContent = `${city.label} has the largest gap. Its mean of ${formatPrice(city.mean)} is ${formatPercent(city.gap.fraction)} above its median of ${formatPrice(city.median)}.`;
  } else {
    const details = leaders.map(city => `${city.label} has a mean of ${formatPrice(city.mean)} and a median of ${formatPrice(city.median)}.`);
    answer.textContent = `${names.format(leaders.map(city => city.label))} tie for the largest gap at ${formatPercent(leaders[0].gap.fraction)}. ${details.join(" ")}`;
  }
  answer.textContent += otherTies(ranking);

  const paragraph = document.createElement("p");
  const outliers = leaders.map(city => `a ${formatPrice(city.highPrice)} sale in ${city.label}`);
  const revised = leaders.map(city => `${city.label} at a mean of ${formatPrice(city.meanWithoutHigh)} and a median of ${formatPrice(city.medianWithoutHigh)}`);
  paragraph.textContent = `High reported prices pull up the mean, including ${names.format(outliers)}. Removing the highest sale from each leading city would leave ${names.format(revised)}.`;
  explanation.replaceChildren(paragraph);
  return true;
}

function renderRankAnswer({ cities, unfiltered, filtered }) {
  const changed = cities.filter(city => city.rank_change);
  const answer = document.getElementById("rank-answer");
  answer.textContent = changed.length
    ? `${formatCount(changed.length)} ${changed.length === 1 ? "city changes" : "cities change"} rank under the valid-price rule.`
    : "No city moves between ranks under the valid-price rule.";

  const changes = document.getElementById("rank-changes");
  changes.hidden = !changed.length;
  changes.replaceChildren(...changed.map(city => {
    const row = document.createElement("li");
    const name = document.createElement("strong");
    name.textContent = city.label;
    row.append(name, ` · Rank ${city.unfiltered_rank} to ${city.filtered_rank} · ${formatRankChange(city.rank_change)}`);
    return row;
  }));

  const tieText = [[unfiltered, "all sales"], [filtered, "valid prices"]].flatMap(([ranking, scope]) =>
    ranking.filter(group => group.items.length > 1).map(({ rank, items }) =>
      `${names.format(items.map(city => city.label))} tie for rank ${rank} using ${scope}.`));
  const unranked = cities.filter(city => city.filtered_rank === null);
  if (unranked.length) tieText.push(`${names.format(unranked.map(city => city.label))} had no sales in the valid price range.`);
  const rankingNote = document.getElementById("rank-notes");
  rankingNote.textContent = tieText.join(" ");
  rankingNote.hidden = !tieText.length;
}

function renderCampusChangeAnswer({ ranking, unranked }) {
  const top = ranking[0];
  const leaders = top?.value.fraction > 0 ? top.items : [];
  let answer = "No campus area had an increase in median sale price.";
  if (leaders.length === 1) {
    answer = `${leaders[0].label} had the largest increase at ${formatSignedPercent(top.value.fraction)}.`;
  } else if (leaders.length > 1) {
    answer = `${names.format(leaders.map(campus => campus.label))} tied for the largest increase at ${formatSignedPercent(top.value.fraction)}.`;
  }
  document.getElementById("campus-change-answer").textContent = answer + otherTies(ranking, { firstRank: leaders.length ? 2 : 1 });

  const decreases = ranking.filter(({ value }) => value.fraction < 0).flatMap(({ items }) => items);
  document.getElementById("campus-decrease-summary").textContent = decreases.length
    ? `${formatCount(decreases.length)} campus ${decreases.length === 1 ? "area had a decrease" : "areas had decreases"}.`
    : "No campus area had a decrease in median sale price.";
  const list = document.getElementById("campus-decreases");
  list.hidden = !decreases.length;
  list.replaceChildren(...decreases.map(campus => {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    name.textContent = campus.label;
    item.append(name, ` · ${formatSignedPercent(campus.pct_change)}`);
    return item;
  }));

  const missing = document.getElementById("campus-change-missing");
  missing.hidden = !unranked.length;
  missing.textContent = unranked.length
    ? `Median price change was unavailable for ${names.format(unranked.map(campus => campus.label))} because at least one year had no eligible sales.`
    : "";
}

function renderDaysOnMarketAnswer({ count, ranking, unranked }, negativeDomCount) {
  const slowest = ranking[0];
  const fastest = ranking.at(-1);
  let answer = "No campus area had eligible sales with a valid listing-to-contract interval.";
  if (slowest && fastest) {
    const slowestNames = names.format(slowest.items.map(campus => campus.label));
    const fastestNames = names.format(fastest.items.map(campus => campus.label));
    if (slowest === fastest) {
      answer = slowest.items.length === 1
        ? `Only ${slowestNames} had an eligible median, at ${formatDays(slowest.value)}.`
        : `${slowestNames} tied for both fastest and slowest at ${formatDays(slowest.value)}.`;
    } else {
      const slowestVerb = slowest.items.length === 1 ? "was slowest" : "tied for slowest";
      const fastestVerb = fastest.items.length === 1 ? "was fastest" : "tied for fastest";
      answer = `${slowestNames} ${slowestVerb} at ${formatDays(slowest.value)}. ${fastestNames} ${fastestVerb} at ${formatDays(fastest.value)}.`;
    }
  }
  document.getElementById("campus-days-answer").textContent = answer + otherTies(ranking.slice(0, -1));

  const dates = negativeDomCount === 0
    ? "The source CSV contains no negative intervals."
    : `The source CSV contains ${formatCount(negativeDomCount)} negative ${negativeDomCount === 1 ? "interval" : "intervals"}.`;
  document.getElementById("campus-days-scope").textContent =
    `Uses ${formatCount(count)} valid-price sales with valid listing and contract dates. Same-day contracts count as zero days. Negative intervals are excluded. ${dates}`;

  const missing = document.getElementById("campus-days-missing");
  missing.hidden = !unranked.length;
  missing.textContent = unranked.length
    ? `Median days on market was unavailable for ${names.format(unranked.map(campus => campus.label))} because no sales met both rules.`
    : "";
}

function renderTaxBurdenAnswer({ count, ranking, unranked }) {
  const highest = ranking[0];
  const lowest = ranking.at(-1);
  let answer = "No campus area had sales that met the price and tax rules.";
  if (highest && lowest) {
    const highNames = names.format(highest.items.map(campus => campus.label));
    const lowNames = names.format(lowest.items.map(campus => campus.label));
    const highRate = formatPercent(highest.value.fraction);
    const lowRate = formatPercent(lowest.value.fraction);
    if (highest === lowest) {
      answer = highest.items.length === 1
        ? `Only ${highNames} had an eligible tax burden, at ${highRate}.`
        : `${highNames} tied for both highest and lowest at ${highRate}.`;
    } else {
      const highVerb = highest.items.length === 1 ? "had the highest tax burden" : "tied for the highest tax burden";
      const lowVerb = lowest.items.length === 1 ? "had the lowest" : "tied for the lowest";
      answer = `${highNames} ${highVerb} at ${highRate}. ${lowNames} ${lowVerb} at ${lowRate}.`;
    }
  }
  document.getElementById("campus-tax-answer").textContent = answer + otherTies(ranking.slice(0, -1));
  document.getElementById("campus-tax-scope").textContent =
    `The analysis uses the same ${formatCount(count)} qualifying sales to calculate both totals.`;

  const missing = document.getElementById("campus-tax-missing");
  missing.hidden = !unranked.length;
  missing.textContent = unranked.length
    ? `Tax burden was unavailable for ${names.format(unranked.map(campus => campus.label))} because no sales met both rules.`
    : "";
}

function setupBedroomQuestion(rows) {
  const select = document.getElementById("bedroom-count");
  const answer = document.getElementById("bedroom-answer");
  const chart = document.getElementById("bedroom-chart");
  const figure = chart.closest("figure");
  const axis = figure.querySelector(".axis-row");
  const { choices, defaultBedrooms } = bedroomChoices(rows);

  if (choices.length) {
    select.replaceChildren(...choices.map(bedrooms => new Option(formatCount(bedrooms), String(bedrooms))));
    select.value = String(defaultBedrooms);
  } else {
    select.replaceChildren(new Option("No bedroom counts available", ""));
  }

  function update() {
    const bedrooms = select.value === "" ? null : Number(select.value);
    const result = medianPricesByBedrooms(rows, bedrooms);
    const lowest = result.ranking[0];
    updateQuestionCampus(7, lowest?.items[0]?.label);
    if (bedrooms === null) {
      answer.textContent = "No integer bedroom counts are available.";
    } else if (!lowest) {
      answer.textContent = `No sales with exactly ${formatCount(bedrooms)} ${bedrooms === 1 ? "bedroom" : "bedrooms"} meet the price rule. Try a different bedroom count.`;
    } else {
      const cities = lowest.items;
      const saleCount = count => `${formatCount(count)} ${count === 1 ? "sale" : "sales"}`;
      const description = `the lowest median sale price for ${formatCount(bedrooms)}-bedroom homes at ${formatPrice(lowest.value)}`;
      const summary = cities.length === 1
        ? `${cities[0].label} has ${description}, based on ${saleCount(cities[0].count)}.`
        : `${names.format(cities.map(city => city.label))} tie for ${description}. The qualifying counts are ${names.format(cities.map(city => `${city.label} (${saleCount(city.count)})`))}.`;
      answer.textContent = summary + otherTies(result.ranking);
    }

    axis.hidden = result.count === 0;
    const scale = priceChartScale(result.ranking.at(-1)?.value ?? 0);
    renderPriceChart(chart, result, scale, { showCount: true });
  }

  select.addEventListener("change", update);
  update();
  figure.hidden = false;
  select.disabled = !choices.length;
}

function setupPriceRangeQuestion(rows) {
  const sales = priceRangeSales(rows);
  const answer = document.getElementById("q8-answer");
  const chart = document.getElementById("q8-chart");
  const figure = chart.closest("figure");

  setupPriceRangeControl(document.getElementById("q8-price-range"), (minPrice, maxPrice) => {
    const result = cityDaysOnMarketByPrice(sales, minPrice, maxPrice);
    const { ranking } = result;
    const shortest = ranking[0];
    updateQuestionCampus(8, shortest?.items[0]?.label);
    const range = `${formatPrice(minPrice)} to ${formatPrice(maxPrice)}`;
    if (!shortest) {
      answer.textContent = `No sales from ${range} have a valid listing-to-contract interval. Try a wider price range.`;
      figure.hidden = true;
      renderRankedBarChart(chart, { ranking }, "days", { ascending: true, showCount: true });
      return;
    }

    const saleCount = count => `${formatCount(count)} ${count === 1 ? "sale" : "sales"}`;
    const cities = shortest.items;
    const medianDays = formatDays(shortest.value);
    const summary = cities.length === 1
      ? `${cities[0].label} has the shortest median days on market at ${medianDays}, based on ${saleCount(cities[0].count)}.`
      : `${names.format(cities.map(city => city.label))} tie for the shortest median days on market at ${medianDays}. The qualifying counts are ${names.format(cities.map(city => `${city.label} (${saleCount(city.count)})`))}.`;
    answer.textContent = summary + otherTies(ranking);
    renderRankedBarChart(chart, result, "days", { ascending: true, showCount: true });
    figure.hidden = false;
  });
}

function setupMonthlySalesQuestion(rows) {
  const index = monthlySalesIndex(rows);
  const city = document.getElementById("q9-city");
  const year = document.getElementById("q9-year");
  const answer = document.getElementById("q9-answer");
  const chart = document.getElementById("q9-chart");
  const figure = chart.closest("figure");

  if (index.cities.length) {
    city.replaceChildren(...index.cities.map(name => new Option(name, name)));
    year.replaceChildren(...index.years.map(value => new Option(String(value), String(value))));
    city.value = index.defaultCity;
    year.value = index.defaultYear;
  } else {
    city.replaceChildren(new Option("No cities available", ""));
    year.replaceChildren(new Option("No years available", ""));
  }

  function update() {
    const result = monthlyCitySales(index, city.value, Number(year.value));
    updateQuestionCampus(9, city.value);
    if (!city.value || !year.value) {
      answer.textContent = "The dataset contains no sales with a valid sale date.";
    } else if (result.total === 0) {
      answer.textContent = `No sales were recorded in ${city.value} in ${year.value}. Total sales for this city and year were 0. Try another year or city.`;
    } else {
      const peak = names.format(result.peaks);
      const verb = result.peaks.length === 1 ? "had the most sales" : "tied for the most sales";
      const saleCount = count => `${formatCount(count)} ${count === 1 ? "sale" : "sales"}`;
      answer.textContent = `In ${city.value} in ${year.value}, ${peak} ${verb} at ${saleCount(result.peakCount)}${result.peaks.length === 1 ? "" : " each"}. Total recorded sales for the year were ${formatCount(result.total)}.`;
    }

    figure.querySelector(".monthly-key").hidden = result.peakCount === 0;
    renderSalesColumns(chart, result);
    figure.hidden = false;
  }

  city.addEventListener("change", update);
  year.addEventListener("change", update);
  update();
  city.disabled = year.disabled = !index.cities.length;
}

function setupCampusDistanceQuestion(rows) {
  const index = campusDistanceIndex(rows);
  const controls = document.getElementById("q10-controls");
  const campus = document.getElementById("q10-campus");
  const bedrooms = document.getElementById("q10-bedrooms");
  const answer = document.getElementById("q10-answer");
  const chart = document.getElementById("q10-chart");
  const figure = chart.closest("figure");
  const choices = bedroomChoices(rows).choices.filter(count => count >= 0);
  let budget = DEFAULT_BUDGET;

  campus.replaceChildren(...index.campuses.map(name => new Option(name, name)));
  campus.value = index.defaultCampus ?? "";
  bedrooms.replaceChildren(...choices.map(count => new Option(`${formatCount(count)}+`, String(count))));
  if (choices.length) bedrooms.value = String(choices.includes(DEFAULT_MIN_BEDROOMS) ? DEFAULT_MIN_BEDROOMS : choices[0]);

  function update() {
    const result = campusDistanceByBudget(index, campus.value, budget, Number(bedrooms.value || Infinity));
    updateQuestionCampus(10, campus.value);
    if (!result.count) {
      answer.textContent = "No sales match these filters. Try raising the budget, lowering the minimum bedroom count, or choosing a different campus area.";
      resetChartTooltip(chart);
      chart.replaceChildren();
      figure.hidden = true;
      return;
    }

    const sales = `${formatCount(result.count)} matching ${result.count === 1 ? "sale" : "sales"}`;
    answer.textContent = `At ${campus.value}, the median distance to campus was ${formatMiles(result.median)} among ${sales}.`;
    renderDistanceHistogram(chart, result);
    figure.hidden = false;
  }

  campus.addEventListener("change", update);
  bedrooms.addEventListener("change", update);
  setupBudgetControl(controls, budget, value => {
    budget = value;
    update();
  });
  controls.disabled = !index.campuses.length || !choices.length;
}

function renderPriceRuleInsight(q1, q2, q3) {
  const city = "Athens, GA";
  const allSales = q2.ranking.flatMap(group => group.items).find(item => item.label === city);
  const validSales = q1.ranking.flatMap(group => group.items).find(item => item.label === city);
  const ranks = q3.cities.find(item => item.label === city);
  const excluded = q2.count - q1.count;
  const meanDrop = ranks.unfiltered_mean - ranks.filtered_mean;

  document.getElementById("data-quality-insight").textContent =
    `The data description sheet flags implausibly low and high sale prices. I kept the original records and used an inclusive ${formatPrice(MIN_SALE_PRICE)} to ${formatPrice(MAX_SALE_PRICE)} scope for the standard price comparisons. That retained ${formatCount(q1.count)} of ${formatCount(q2.count)} sales and excluded ${formatCount(excluded)}, or ${formatPercent(excluded / q2.count)}. Some high prices could be genuine luxury sales, so I treat the cutoffs as a consistent comparison rule.`;

  document.getElementById("price-rule-effect").textContent =
    `Athens, GA shows how much that rule can matter. Its largest reported sale was ${formatPrice(allSales.highPrice)}. Removing only that sale would lower the mean from ${formatPrice(allSales.mean)} to ${formatPrice(allSales.meanWithoutHigh)}. Applying the full price rule lowered the mean by ${formatPrice(meanDrop)} and moved Athens from rank ${ranks.unfiltered_rank} to rank ${ranks.filtered_rank}. The median was ${formatPrice(allSales.median)} with all sales and ${formatPrice(validSales.median)} with the rule. The mean weights every dollar in the highest sale, while the median depends on the middle of the ordered prices.`;

  const table = document.getElementById("price-rule-comparison");
  for (const entry of q3.cities.filter(item => item.rank_change)) {
    const row = table.insertRow();
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = entry.label;
    row.append(label);
    row.insertCell().textContent = formatPrice(entry.unfiltered_mean);
    row.insertCell().textContent = formatPrice(entry.filtered_mean);
    row.insertCell().textContent = `${entry.unfiltered_rank} → ${entry.filtered_rank}`;
  }
}

async function loadReport() {
  const status = document.getElementById("status");
  try {
    const response = await fetch("data/college_town_home_sales.csv");
    if (!response.ok) throw new Error(`CSV request failed with status ${response.status}.`);

    const dataset = parseSalesCsv(await response.text());
    const { negativeDomCount } = verifyDataset(dataset);

    // Static questions always receive the complete dataset.
    const q1 = highestMedianPrice(dataset.rows);
    const q2 = largestMeanMedianGap(dataset.rows);
    const q3 = compareMeanPriceRanks(dataset.rows);
    const q4 = compareCampusMedians(dataset.rows);
    const q5 = campusMedianDaysOnMarket(dataset.rows);
    const q6 = campusTaxBurden(dataset.rows);
    const highestPrice = Math.max(...q2.ranking.flatMap(({ items }) => items.flatMap(city => [city.median, city.mean])),
      ...q2.unranked.flatMap(city => [city.median, city.mean]), q1.ranking[0]?.value ?? 0);
    const scale = priceChartScale(highestPrice);

    const largestShift = q3.cities.reduce((leader, city) =>
      Math.abs(city.rank_change) > Math.abs(leader?.rank_change ?? 0) ? city : leader, null);
    const topCity = result => result.ranking[0]?.items[0]?.label;
    updateQuestionCampus(1, topCity(q1));
    updateQuestionCampus(2, topCity(q2));
    updateQuestionCampus(3, largestShift?.label ?? q3.unfiltered[0]?.items[0]?.label);
    updateQuestionCampus(4, topCity(q4));
    updateQuestionCampus(5, topCity(q5));
    updateQuestionCampus(6, topCity(q6));

    renderMedianAnswer(q1);
    const highlightGapLeader = renderGapAnswer(q2);
    renderPriceChart(document.getElementById("median-chart"), q1, scale);
    renderPriceChart(document.getElementById("gap-chart"), q2, scale, { showMean: true, highlightLeader: highlightGapLeader });
    renderRankAnswer(q3);
    renderRankChart(document.getElementById("rank-chart"), q3);
    renderCampusChangeAnswer(q4);
    renderMedianChangeChart(document.getElementById("campus-change-chart"), q4);
    renderDaysOnMarketAnswer(q5, negativeDomCount);
    renderRankedBarChart(document.getElementById("campus-days-chart"), q5, "days");
    renderTaxBurdenAnswer(q6);
    renderRankedBarChart(document.getElementById("campus-tax-chart"), q6, "tax");
    setupBedroomQuestion(dataset.rows);
    setupPriceRangeQuestion(dataset.rows);
    setupMonthlySalesQuestion(dataset.rows);
    setupCampusDistanceQuestion(dataset.rows);
    setupExploration(dataset.rows);
    showCampusCredits(document.getElementById("campus-picture-credits"));

    document.getElementById("price-scope").textContent =
      `The default analysis includes sale prices from ${formatPrice(MIN_SALE_PRICE)} to ${formatPrice(MAX_SALE_PRICE)}, inclusive. This scope excludes obvious errors such as reported zero-dollar sales along with a small number of extreme prices, some of which may reflect genuine luxury sales. Q2, Q3's unfiltered ranking, and Q9 use prices outside this scope.`;
    renderPriceRuleInsight(q1, q2, q3);
    document.getElementById("report").hidden = false;
    status.hidden = true;
    const question = document.getElementById(window.location.hash.slice(1));
    if (question?.matches("#report > section, #report [data-section-anchor]")) question.scrollIntoView();
  } catch (error) {
    status.textContent = "The home sales data could not be loaded or verified. Reload the page to try again.";
    console.error(error);
  }
}

loadReport();
