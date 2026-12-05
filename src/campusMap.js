import { campusKey, groupBy } from "./dataRules.js?v=6";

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
    button.textContent = String(index + 1);
    button.className = "map-marker";
    button.setAttribute("aria-label", name);
    button.title = name;
    button.addEventListener("click", () => selectCampus(value));
    markers.append(button);

    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x);
    line.setAttribute("y1", y);
    leaders.append(line);

    const label = document.createElement("button");
    label.type = "button";
    label.className = "map-key-button";
    label.textContent = `${index + 1}. ${name}`;
    label.addEventListener("click", () => selectCampus(value));
    key.append(label);

    button.hidden = !coords.length;
    line.hidden = !coords.length;
    return { value, button, label, line, x, y };
  });

  function layout() {
    if (!markers.clientWidth) return;
    const spacing = 31 * width / markers.clientWidth;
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
  return place => {
    for (const point of points) {
      point.button.setAttribute("aria-pressed", String(point.value === place));
      point.label.setAttribute("aria-pressed", String(point.value === place));
    }
  };
}
