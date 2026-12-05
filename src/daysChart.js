import { addChartTooltip, resetChartTooltip } from "./chartTooltip.js";
import { formatCount, formatDays, formatMetric } from "./dataRules.js";

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderDaysChart(chart, { ranking, unranked }) {
  const slowest = ranking[0];
  const fastest = ranking.at(-1);
  const scale = Math.max(10, Math.ceil((slowest?.value ?? 0) / 10) * 10);
  const tickLabels = chart.closest("figure").querySelectorAll(".days-ticks span");
  for (const [index, tick] of tickLabels.entries()) tick.textContent = formatMetric(index * scale / 2);

  resetChartTooltip(chart);
  chart.replaceChildren();
  for (const group of [...ranking, { rank: null, items: unranked }]) {
    const { rank, items } = group;
    const tied = rank !== null && items.length > 1;
    const extreme = group === slowest || group === fastest;
    let distinction = tied ? `Tied for rank ${rank}` : "";
    if (group === slowest && group === fastest) distinction = tied ? "Fastest and slowest (tie)" : "Fastest and slowest";
    else if (group === slowest) distinction = tied ? "Slowest (tie)" : "Slowest";
    else if (group === fastest) distinction = tied ? "Fastest (tie)" : "Fastest";

    for (const campus of items) {
      const row = element("li", "chart-row campus-chart-grid days-row");
      if (extreme) row.classList.add("chart-leader");
      if (tied) row.classList.add("chart-tie");
      if (group === fastest) row.classList.add("days-fastest");
      if (group === slowest) row.classList.add("days-slowest");

      const label = element("div", "days-label");
      const trigger = element("button", "city", campus.label);
      trigger.type = "button";
      label.append(trigger);
      if (distinction) label.append(element("span", "gap tie-label", distinction));

      const track = element("div", "bar-track days-track");
      track.setAttribute("aria-hidden", "true");
      if (campus.median !== null) {
        const bar = element("span", "bar days-bar");
        bar.style.width = `${campus.median / scale * 100}%`;
        track.append(bar);
      }

      const value = campus.median === null ? "Unavailable" : formatDays(campus.median);
      row.append(label, track, element("span", "chart-value campus-chart-value", value));
      const details = [
        campus.label,
        `Median days on market ${value}`,
        `Sample size ${formatCount(campus.count)} ${campus.count === 1 ? "sale" : "sales"}`,
        distinction
      ].filter(Boolean);
      addChartTooltip(row, trigger, `${chart.id}-details-${chart.childElementCount}`, details.join(" · "));
      chart.append(row);
    }
  }
}
