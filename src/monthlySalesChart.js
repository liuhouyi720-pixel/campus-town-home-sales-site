import { chartTransition } from "./chartMotion.js";
import { addChartTooltip, resetChartTooltip } from "./chartTooltip.js?v=7";
import { formatCount } from "./dataRules.js?v=3";

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderSalesColumns(chart, { bars, peakCount }) {
  const step = Math.max(2, 10 ** Math.floor(Math.log10(Math.max(1, peakCount))));
  const scale = Math.max(step, Math.ceil(peakCount * 1.12 / step) * step);
  const axis = chart.closest("figure").querySelector(".monthly-y-axis");
  axis.replaceChildren(...[scale, scale / 2, 0].map(value => element("span", "", formatCount(value))));

  const finishTransition = chartTransition(chart, ".monthly-bar", "height");
  resetChartTooltip(chart);
  chart.replaceChildren();
  for (const { shortName, name, count, peak } of bars) {
    const row = element("li", peak ? "monthly-column monthly-peak" : "monthly-column");
    const trigger = element("button", "monthly-trigger");
    trigger.type = "button";
    const sales = `${formatCount(count)} ${count === 1 ? "sale" : "sales"}`;
    trigger.setAttribute("aria-label", `${name}, ${sales}${peak ? ", peak month" : ""}`);

    const plot = element("span", "monthly-plot");
    plot.setAttribute("aria-hidden", "true");
    plot.style.setProperty("--bar-height", `${count / scale * 100}%`);
    plot.append(element("span", "monthly-bar"), element("span", "monthly-count", formatCount(count)));
    const label = element("span", "monthly-label", shortName);
    label.setAttribute("aria-hidden", "true");
    trigger.append(plot, label);
    row.append(trigger);
    addChartTooltip(row, trigger, `${chart.id}-details-${chart.childElementCount}`,
      `${name} · ${sales}${peak ? " · Peak month" : ""}`);
    row.dataset.motionKey = name;
    chart.append(row);
  }
  finishTransition();
}
