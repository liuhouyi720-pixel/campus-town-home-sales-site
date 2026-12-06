import { addChartTooltip, resetChartTooltip } from "./chartTooltip.js?v=9";
import { formatPrice, formatSignedPercent, formatSignedPrice } from "./dataRules.js";

export function renderMedianChangeChart(chart, { ranking, unranked }) {
  const maxChange = Math.max(0, ...ranking.map(({ value }) => Math.abs(value.fraction)));
  const step = 0.02;
  const scale = Math.max(step, Math.ceil(maxChange / step) * step);
  const figure = chart.closest("figure");
  for (const [index, tick] of figure.querySelectorAll(".diverge-ticks span").entries()) {
    tick.textContent = formatSignedPercent((index - 1) * scale);
  }

  resetChartTooltip(chart);
  chart.replaceChildren();
  for (const { rank, items } of [...ranking, { rank: null, items: unranked }]) {
    const tied = rank !== null && items.length > 1;
    for (const campus of items) {
      const { label, median_2024, median_2025, difference, pct_change } = campus;
      const row = document.createElement("li");
      row.className = "chart-row campus-chart-grid diverge-row";
      if (rank === 1 && pct_change > 0) row.classList.add("chart-leader");
      if (tied) row.classList.add("chart-tie");

      const campusLabel = document.createElement("div");
      campusLabel.className = "diverge-label";
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "city";
      trigger.textContent = label;
      campusLabel.append(trigger);
      if (tied) {
        const tie = document.createElement("span");
        tie.className = "gap tie-label";
        tie.textContent = `Tied for rank ${rank}`;
        campusLabel.append(tie);
      }

      const track = document.createElement("div");
      track.className = "diverge-track";
      track.setAttribute("aria-hidden", "true");
      if (pct_change) {
        const bar = document.createElement("span");
        bar.className = pct_change > 0 ? "diverge-bar diverge-increase" : "diverge-bar diverge-decrease";
        bar.style.width = `${Math.abs(pct_change) / scale * 50}%`;
        track.append(bar);
      }

      const changeText = pct_change === null ? "Unavailable" : formatSignedPercent(pct_change);
      const value = document.createElement("span");
      value.className = "chart-value campus-chart-value diverge-value";
      value.textContent = changeText;
      row.append(campusLabel, track, value);

      const details = [
        label,
        `2024 median ${median_2024 === null ? "unavailable" : formatPrice(median_2024)}`,
        `2025 median ${median_2025 === null ? "unavailable" : formatPrice(median_2025)}`,
        `Dollar difference ${difference === null ? "unavailable" : formatSignedPrice(difference)}`,
        `Percent change ${changeText}`
      ];
      addChartTooltip(row, trigger, `${chart.id}-details-${chart.childElementCount}`, details.join(" · "));
      chart.append(row);
    }
  }
}
