import { addChartTooltip, resetChartTooltip } from "./chartTooltip.js?v=7";
import { formatCount, formatPrice } from "./dataRules.js";

function positionGroups(groups) {
  let next = 0;
  return groups.flatMap(({ rank, items }) => {
    const center = next + items.length / 2;
    next += items.length;
    return items.map(({ label }) => ({ label, rank, center, tied: rank !== null && items.length > 1 }));
  });
}

export function formatRankChange(change) {
  if (change === null) return "No filtered rank";
  if (change === 0) return "Unchanged (0 positions)";
  const count = Math.abs(change);
  return `${change > 0 ? "Up" : "Down"} ${formatCount(count)} ${count === 1 ? "position" : "positions"}`;
}

export function renderRankChart(chart, { cities, unfiltered, filtered }) {
  resetChartTooltip(chart);
  const byCity = new Map(cities.map(city => [city.label, city]));
  const unranked = cities.filter(city => city.filtered_rank === null);
  const leftPositions = positionGroups(unfiltered);
  const rightPositions = positionGroups([...filtered, { rank: null, items: unranked }]);
  const rightByCity = new Map(rightPositions.map(position => [position.label, position]));

  const lines = document.createElement("div");
  lines.className = "slope-lines";
  lines.setAttribute("aria-hidden", "true");
  const left = document.createElement("ol");
  left.className = "slope-side slope-left";
  left.setAttribute("aria-label", "All sales ranks");
  left.setAttribute("role", "list");
  const right = document.createElement("ol");
  right.className = "slope-side slope-right";
  right.setAttribute("aria-label", "Valid prices ranks");
  right.setAttribute("role", "list");

  const linesByCity = new Map();
  for (const { label, center } of leftPositions) {
    const end = rightByCity.get(label).center;
    const { rank_change: change } = byCity.get(label);
    const line = document.createElement("span");
    line.className = "slope-line";
    line.dataset.city = label;
    line.style.setProperty("--line-start", `${Math.min(center, end) / cities.length * 100}%`);
    line.style.setProperty("--line-extent", `${Math.abs(end - center) / cities.length * 100}%`);
    if (end < center) line.classList.add("slope-line-rise");
    if (change) line.classList.add("slope-line-changed");
    linesByCity.set(label, line);
    lines.append(line);
  }

  for (const [side, positions] of [[left, leftPositions], [right, rightPositions]]) {
    for (const [index, { label, rank, tied }] of positions.entries()) {
      const city = byCity.get(label);
      const entry = document.createElement("li");
      entry.className = "slope-slot";
      if (city.rank_change) entry.classList.add("slope-slot-changed");
      if (tied) entry.classList.add("slope-slot-tied");
      const trigger = document.createElement("button");
      trigger.className = "slope-city";
      trigger.type = "button";
      const cityName = document.createElement("span");
      cityName.className = "slope-city-name";
      cityName.textContent = city.label;
      const rankLabel = document.createElement("span");
      rankLabel.className = "slope-rank";
      rankLabel.textContent = rank === null ? "—" : `${formatCount(rank)}${tied ? "=" : ""}`;
      rankLabel.setAttribute("aria-hidden", "true");
      trigger.setAttribute("aria-label", `${city.label}, ${rank === null ? "unranked" : `${tied ? "tied for " : ""}rank ${rank}`}`);
      trigger.append(cityName, rankLabel);
      entry.append(trigger);

      const filteredSummary = city.filtered_rank === null
        ? "Valid prices unranked"
        : `Valid prices rank ${city.filtered_rank}, mean ${formatPrice(city.filtered_mean)}`;
      const delta = city.rank_change === null
        ? "Rank change unavailable"
        : `Rank change ${city.rank_change > 0 ? "+" : ""}${formatCount(city.rank_change)}`;
      const details = `${city.label} · All sales rank ${city.unfiltered_rank}, mean ${formatPrice(city.unfiltered_mean)} · ${filteredSummary} · ${delta} · ${formatRankChange(city.rank_change)}`;
      addChartTooltip(entry, trigger, `${chart.id}-${side === left ? "left" : "right"}-${index}`, details,
        visible => linesByCity.get(label).classList.toggle("slope-line-active", visible));
      side.append(entry);
    }
  }

  chart.replaceChildren(left, lines, right);
}
