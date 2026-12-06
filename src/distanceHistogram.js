import { formatMetric, formatMiles } from "./dataRules.js?v=6";
import { renderSalesColumns } from "./monthlySalesChart.js?v=9";

export function renderDistanceHistogram(chart, { bins, median }) {
  const figure = chart.closest("figure");
  const maximum = bins.at(-1).end;
  const plot = chart.closest(".monthly-chart");
  plot.style.setProperty("--histogram-columns", bins.length);
  plot.style.setProperty("--median-position", `${median / maximum * 100}%`);
  figure.querySelector("#q10-median-label").textContent = `Median ${formatMiles(median)}`;
  const ticks = figure.querySelectorAll(".histogram-ticks span");
  for (const [index, tick] of ticks.entries()) tick.textContent = formatMetric(maximum * index / (ticks.length - 1));

  const bars = bins.map(({ start, end, count }, index) => ({
    shortName: "",
    name: `${formatMetric(start)} to ${index === bins.length - 1 ? "" : "under "}${formatMiles(end)}`,
    count
  }));
  renderSalesColumns(chart, { bars, peakCount: Math.max(...bins.map(bin => bin.count)) });
}
