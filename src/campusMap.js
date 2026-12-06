import { campusKey, formatCount, formatPrice, groupBy, median } from "./dataRules.js?v=6";
import { addChartTooltip } from "./chartTooltip.js?v=9";
import { campusBadge } from "./campusScenes.js?v=10";
import { campusMedia } from "./data/campusMedia.js?v=10";

const width = 972;
const height = 575;

export function createCampusMap(root, rows, selectCampus) {
  const markers = root.querySelector(".map-markers");
  const leaders = root.querySelector(".map-leaders");
  const key = root.querySelector(".map-key");
  const areas = [...groupBy(rows, campusKey)].sort(([a], [b]) => a.localeCompare(b));
  const points = areas.map(([name, sales], index) => {
    const coords = sales.filter(row => Number.isFinite(row.latitude) && Number.isFinite(row.longitude));
    const longitude = coords.reduce((sum, row) => sum + row.longitude, 0) / coords.length;
    const latitude = coords.reduce((sum, row) => sum + row.latitude, 0) / coords.length;
    // Same equirectangular projection and viewport as the bundled state boundaries.
    const x = 16 * (longitude + 125) + 12;
    const y = 22 * (50 - latitude);
    const value = `campus:${name}`;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "map-marker";
    const media = campusMedia.get(name);
    button.style.setProperty("--campus-color", media.primaryColor);
    button.append(campusBadge(media));
    button.setAttribute("aria-label", name);
    const pulse = document.createElement("span");
    pulse.className = "map-pulse";
    pulse.setAttribute("aria-hidden", "true");
    button.append(pulse);
    markers.append(button);

    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x);
    line.setAttribute("y1", y);
    leaders.append(line);

    const label = document.createElement("button");
    label.type = "button";
    label.className = "map-key-button";
    label.append(campusBadge(media), name);
    key.append(label);

    function select() {
      selectCampus(value);
      if (button.getAttribute("aria-pressed") === "true" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        pulse.getAnimations().forEach(animation => animation.cancel());
        pulse.animate([{ transform: "scale(1)", opacity: 0.8 }, { transform: "scale(1.9)", opacity: 0 }],
          { duration: 400, easing: "ease-out" });
      }
    }
    const highlight = visible => {
      button.classList.toggle("map-hover", visible);
      label.classList.toggle("map-hover", visible);
    };
    button.addEventListener("click", select);
    label.addEventListener("click", select);
    const updateMarkerTip = addChartTooltip(button, button, `map-tooltip-${index}`, name, highlight, root);
    const updateKeyTip = addChartTooltip(label, label, `map-key-tooltip-${index}`, name, highlight, root);

    button.hidden = !coords.length;
    line.hidden = !coords.length;
    return { name, city: media.city, value, button, label, line, x, y, updateMarkerTip, updateKeyTip };
  });

  function layout() {
    const marker = points.find(point => !point.button.hidden)?.button;
    if (!marker || !markers.clientWidth) return;
    const spacing = (marker.offsetWidth + 5) * width / markers.clientWidth;
    const inset = spacing / 2;
    const placed = points.filter(point => Number.isFinite(point.x)).map(point => ({ point, x: point.x, y: point.y }));
    for (let pass = 0; pass < 24; pass += 1) {
      for (let i = 0; i < placed.length; i += 1) {
        const a = placed[i];
        for (const b of placed.slice(i + 1)) {
          const dx = b.x - a.x || 0.1;
          const dy = b.y - a.y;
          const distance = Math.hypot(dx, dy);
          if (distance >= spacing) continue;
          const offset = (spacing - distance) / distance / 2;
          a.x -= dx * offset;
          a.y -= dy * offset;
          b.x += dx * offset;
          b.y += dy * offset;
        }
      }
      for (const point of placed) {
        point.x = Math.max(inset, Math.min(width - inset, point.x));
        point.y = Math.max(inset, Math.min(height - inset, point.y));
      }
    }

    for (const { point, x, y } of placed) {
      point.button.style.left = `${x / width * 100}%`;
      point.button.style.top = `${y / height * 100}%`;
      point.line.setAttribute("x2", x);
      point.line.setAttribute("y2", y);
    }
  }

  new ResizeObserver(layout).observe(markers);
  return (place, filteredSales) => {
    const byCampus = groupBy(filteredSales, row => row.campus);
    markers.classList.toggle("map-has-selection", place.startsWith("campus:"));
    for (const point of points) {
      const selected = String(point.value === place);
      point.button.setAttribute("aria-pressed", selected);
      point.label.setAttribute("aria-pressed", selected);
      const sales = byCampus.get(point.name) ?? [];
      const price = median(sales.map(sale => sale.price));
      const text = `${point.name} · ${point.city} · Median sale price ${price === null ? "unavailable" : formatPrice(price)} · ${formatCount(sales.length)} ${sales.length === 1 ? "sale" : "sales"}`;
      point.updateMarkerTip(text);
      point.updateKeyTip(text);
    }
  };
}
