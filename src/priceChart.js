import { chartTransition } from "./chartMotion.js";
import { addChartTooltip, resetChartTooltip } from "./chartTooltip.js?v=7";
import { formatCount, formatPercent, formatPrice } from "./dataRules.js?v=2";

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function priceChartScale(maximum) {
  const step = 200_000;
  return Math.max(step, Math.ceil(maximum / step) * step);
}

export function renderPriceChart(chart, { ranking, unranked }, scale, { showMean = false, showCount = false, highlightLeader = true } = {}) {
  const ticks = chart.closest("figure").querySelector(".ticks");
  ticks.replaceChildren(...[0, 0.25, 0.5, 0.75, 1].map(fraction => element("span", "", formatPrice(fraction * scale))));

  const finishTransition = showCount ? chartTransition(chart, ".bar", "width") : () => {};
  resetChartTooltip(chart);
  chart.replaceChildren();
  const groups = [...ranking, { rank: null, items: unranked }];
  for (const { rank, items } of groups) {
    const tied = rank !== null && items.length > 1;
    for (const city of items) {
      const row = element("li", "chart-grid chart-row");
      if (rank === 1 && highlightLeader) row.classList.add("chart-leader");
      if (tied) row.classList.add("chart-tie");

      const label = element("div", "city-label");
      const trigger = element("button", "city", city.label);
      trigger.type = "button";
      label.append(trigger);
      const count = `${formatCount(city.count)} ${city.count === 1 ? "sale" : "sales"}`;
      const rankText = rank === null ? "Unranked" : tied ? `Tied for rank ${rank}` : `Rank ${rank}`;
      const gap = city.gap ? formatPercent(city.gap.fraction) : "Undefined";
      if (showMean) label.append(element("span", "gap", `Gap ${gap}`));
      if (showCount) label.append(element("span", "sale-count", count));
      if (tied) label.append(element("span", "gap tie-label", rankText));

      const series = [{ name: "Median", value: city.median }];
      if (showMean) series.push({ name: "Mean", value: city.mean });
      const bars = element("div", "bars");
      const seriesText = [];
      for (const { name, value } of series) {
        const line = element("div", "series");
        const track = element("div", "bar-track");
        track.setAttribute("aria-hidden", "true");
        const bar = element("span", `bar bar-${name.toLowerCase()}`);
        bar.style.width = `${Math.max(0, value) / scale * 100}%`;
        track.append(bar);

        const formatted = value === null ? "No valid sales" : formatPrice(value);
        const price = element("span", "chart-value");
        price.append(element("span", "sr-only", `${name} sale price `), formatted);
        line.append(track, price);
        bars.append(line);
        seriesText.push(`${name} ${formatted}`);
      }

      const details = [
        city.label, rankText, ...seriesText,
        ...(showMean ? [`Gap ${gap}`] : []),
        count
      ];
      row.append(label, bars);
      addChartTooltip(row, trigger, `${chart.id}-details-${chart.childElementCount}`, details.join(" · "));
      row.dataset.motionKey = city.label;
      chart.append(row);
    }
  }
  finishTransition();
}
