import { formatMedianMiles } from "./dataRules.js?v=5";
import { renderSalesColumns } from "./monthlySalesChart.js?v=5";

export function renderDistanceHistogram(chart, { bins, median }) {
  const figure = chart.closest("figure");
  const maximum = bins.at(-1).end;
  const plot = chart.closest(".monthly-chart");
  plot.style.setProperty("--histogram-columns", bins.length);
  plot.style.setProperty("--median-position", `${median / maximum * 100}%`);
  figure.querySelector("#q10-median-label").textContent = `Median ${formatMedianMiles(median)}`;
  const ticks = figure.querySelectorAll(".histogram-ticks span");
  for (const [index, tick] of ticks.entries()) tick.textContent = String(maximum * index / (ticks.length - 1));

  const bars = bins.map(({ start, end, count }, index) => ({
    shortName: "",
    name: `${start} to ${index === bins.length - 1 ? "" : "under "}${end} miles`,
    count
  }));
  renderSalesColumns(chart, { bars, peakCount: Math.max(...bins.map(bin => bin.count)) });
}
