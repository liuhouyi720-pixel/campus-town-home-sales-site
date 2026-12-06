import { chartTransition } from "./chartMotion.js";
import { addChartTooltip, resetChartTooltip } from "./chartTooltip.js?v=9";
import { formatCount, formatDays, formatMetric, formatPercent, formatPrice } from "./dataRules.js?v=6";

const metrics = {
  days: {
    valueFor: campus => campus.median,
    formatTick: formatMetric,
    formatValue: formatDays,
    step: 10,
    high: "Slowest", low: "Fastest", both: "Fastest and slowest",
    details: (campus, value) => [
      `Median days on market ${value}`,
      `Sample size ${formatCount(campus.count)} ${campus.count === 1 ? "sale" : "sales"}`
    ]
  },
  tax: {
    valueFor: campus => campus.tax_burden_pct,
    formatTick: formatPercent,
    formatValue: formatPercent,
    step: 0.005,
    high: "Highest", low: "Lowest", both: "Highest and lowest",
    details: (campus, value) => [
      `Property tax burden ${value}`,
      `Total annual tax ${formatPrice(campus.totalTax)}`,
      `Total sale price ${formatPrice(campus.totalPrice)}`,
      `Qualifying row count ${formatCount(campus.count)}`
    ]
  }
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderRankedBarChart(chart, { ranking, unranked = [] }, metric, { ascending = false, showCount = false } = {}) {
  const { valueFor, formatTick, formatValue, step, high, low, both, details } = metrics[metric];
  const highest = ascending ? ranking.at(-1) : ranking[0];
  const lowest = ascending ? ranking[0] : ranking.at(-1);
  const maximum = highest ? valueFor(highest.items[0]) : 0;
  const scale = Math.max(step, Math.ceil(maximum / step) * step);
  const tickLabels = chart.closest("figure").querySelectorAll(".campus-bar-ticks span");
  for (const [index, tick] of tickLabels.entries()) tick.textContent = formatTick(index * scale / 2);

  const finishTransition = showCount ? chartTransition(chart, ".campus-bar", "width") : () => {};
  resetChartTooltip(chart);
  chart.replaceChildren();
  for (const group of [...ranking, { rank: null, items: unranked }]) {
    const { rank, items } = group;
    const tied = rank !== null && items.length > 1;
    const extreme = group === lowest || (!ascending && group === highest);
    let distinction = tied ? `Tied for rank ${rank}` : "";
    if (extreme) {
      const label = !ascending && highest === lowest ? both : group === lowest ? low : high;
      distinction = tied ? `${label} (tie)` : label;
    }

    for (const campus of items) {
      const row = element("li", `chart-row campus-chart-grid campus-bar-row ${metric}-row`);
      if (extreme) row.classList.add("chart-leader");
      if (tied) row.classList.add("chart-tie");
      if (group === lowest) row.classList.add("campus-bar-low", `${metric}-${low.toLowerCase()}`);
      if (!ascending && group === highest) row.classList.add("campus-bar-high", `${metric}-${high.toLowerCase()}`);

      const label = element("div", "campus-bar-label");
      const trigger = element("button", "city", campus.label);
      trigger.type = "button";
      label.append(trigger);
      if (showCount) label.append(element("span", "sale-count", `${formatCount(campus.count)} ${campus.count === 1 ? "sale" : "sales"}`));
      if (distinction) label.append(element("span", "gap tie-label", distinction));

      const track = element("div", `bar-track campus-bar-track ${metric}-track`);
      track.setAttribute("aria-hidden", "true");
      const metricValue = valueFor(campus);
      if (metricValue !== null || showCount) {
        const bar = element("span", `bar campus-bar ${metric}-bar`);
        bar.style.width = `${(metricValue ?? 0) / scale * 100}%`;
        track.append(bar);
      }

      const value = metricValue === null ? "Unavailable" : formatValue(metricValue);
      row.append(label, track, element("span", "chart-value campus-chart-value", value));
      const tooltip = [campus.label, ...details(campus, value), distinction].filter(Boolean);
      addChartTooltip(row, trigger, `${chart.id}-details-${chart.childElementCount}`, tooltip.join(" · "));
      row.dataset.motionKey = campus.label;
      chart.append(row);
    }
  }
  finishTransition();
}
