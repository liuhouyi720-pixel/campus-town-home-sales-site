import { formatCount, formatDays, formatMiles, formatPrice } from "./dataRules.js?v=6";
import { animateMetric, chartTransition } from "./chartMotion.js";
import { createCampusMap } from "./campusMap.js?v=13";
import { createCampusScene } from "./campusScenes.js?v=10";
import { setupPriceRangeControl } from "./priceRangeControl.js?v=6";
import { citySummaries, defaults, explorationData, explorationSales, featureFields, featureOptions, matchPlace, readExploreFilters, saleSummary, writeExploreFilters } from "./explorationData.js";

const formatters = { count: formatCount, price: formatPrice, days: formatDays, miles: formatMiles };
const optionLabel = value => value[0].toUpperCase() + value.slice(1);

function fillPlaceOptions(select, { campuses, cities }, includeAll = false) {
  if (includeAll) select.add(new Option("All places", ""));
  for (const [name, type, values] of [["Campus areas", "campus", campuses], ["Cities", "city", cities]]) {
    const group = document.createElement("optgroup");
    group.label = name;
    group.append(...values.map(value => new Option(value, `${type}:${value}`)));
    select.add(group);
  }
}

function fillOptions(select, entries, emptyLabel) {
  select.replaceChildren(...(emptyLabel ? [new Option(emptyLabel, "")] : []),
    ...entries.map(([label, value]) => new Option(label, value)));
}

function displayStats(root, stats, animate = false) {
  for (const [key, formatter] of Object.entries(formatters)) {
    const node = root.querySelector(`[data-stat="${key}"]`);
    if (animate) animateMetric(node, stats[key], formatter);
    else node.textContent = stats[key] === null ? "—" : formatter(stats[key]);
  }
}

function sortableTable(table) {
  let data = [];
  let column = "count";
  let direction = -1;
  const headers = [...table.tHead.querySelectorAll("th")];
  const body = table.tBodies[0];

  function draw() {
    for (const header of headers) {
      const button = header.querySelector("button");
      const active = button.dataset.sort === column;
      if (active) header.setAttribute("aria-sort", direction === 1 ? "ascending" : "descending");
      else header.removeAttribute("aria-sort");
      button.querySelector("span").textContent = active ? (direction === 1 ? "↑" : "↓") : "↕";
    }

    const ordered = [...data].sort((a, b) => {
      if (column === "city") return direction * a.city.localeCompare(b.city);
      if (a[column] === null) return b[column] === null ? a.city.localeCompare(b.city) : 1;
      if (b[column] === null) return -1;
      return direction * (a[column] - b[column]) || a.city.localeCompare(b.city);
    });
    const finishTransition = chartTransition(body, ".explore-sale-bar", "width");
    const maximum = Math.max(1, ...ordered.map(item => item.count));
    body.replaceChildren();
    for (const item of ordered) {
      const row = body.insertRow();
      row.dataset.motionKey = item.city;
      const name = document.createElement("th");
      name.scope = "row";
      name.textContent = item.city;
      row.append(name);
      for (const [key, formatter] of Object.entries(formatters)) {
        const cell = row.insertCell();
        cell.textContent = item[key] === null ? "—" : formatter(item[key]);
        if (key === "count") {
          cell.className = "explore-volume";
          const bar = document.createElement("span");
          bar.className = "explore-sale-bar";
          bar.setAttribute("aria-hidden", "true");
          bar.style.width = `${item.count / maximum * 100}%`;
          cell.prepend(bar);
        }
      }
    }
    finishTransition();
  }

  for (const header of headers) {
    header.querySelector("button").addEventListener("click", event => {
      const next = event.currentTarget.dataset.sort;
      direction = column === next ? -direction : next === "city" ? 1 : -1;
      column = next;
      draw();
    });
  }

  return rows => {
    data = rows;
    draw();
  };
}

export function setupExploration(rows) {
  const model = explorationData(rows);
  const root = document.getElementById("explore");
  const filters = root.querySelector("#explore-filters");
  const selects = [...filters.querySelectorAll("select")];
  const compare = [...root.querySelectorAll("[data-compare-place]")];
  const link = root.querySelector("#explore-link");
  const chip = root.querySelector("#explore-place-chip");
  const placeSelect = filters.elements.namedItem("place");
  let state = readExploreFilters(new URLSearchParams(location.search), model);
  let narrowed = [];
  filters.addEventListener("submit", event => event.preventDefault());

  fillPlaceOptions(placeSelect, model, true);
  fillOptions(filters.elements.namedItem("year"), model.years.map(value => [value, value]), "All years");
  fillOptions(filters.elements.namedItem("beds"), model.beds.map(value => [value, value]), "Any bedrooms");
  for (const key of Object.keys(featureFields)) {
    fillOptions(filters.elements.namedItem(key), featureOptions.map(value => [optionLabel(value), value]));
  }
  const comparisonScenes = compare.map(select => createCampusScene(select.closest(".compare-card"), "comparison"));
  for (const [index, select] of compare.entries()) {
    fillPlaceOptions(select, model);
    select.value = `campus:${model.campuses[index] ?? model.campuses[0]}`;
    select.addEventListener("change", drawComparison);
  }

  function setPlace(value) {
    state.place = value;
    placeSelect.value = value;
    render();
  }
  const highlightMap = createCampusMap(root.querySelector(".campus-map"), rows, value => setPlace(state.place === value ? "" : value));
  chip.addEventListener("click", () => {
    setPlace("");
    placeSelect.focus();
  });
  const updateTable = sortableTable(root.querySelector("table"));

  function drawComparison() {
    for (const [index, select] of compare.entries()) {
      const stats = saleSummary(narrowed.filter(row => matchPlace(row, select.value)));
      displayStats(select.closest(".compare-card"), stats);
      const headline = stats.price === null ? "No matching sales" : `${formatPrice(stats.price)} median sale price`;
      comparisonScenes[index](select.value, model.places.get(select.value), headline);
    }
  }

  function render() {
    narrowed = explorationSales(model.sales, state);
    const visible = narrowed.filter(row => matchPlace(row, state.place));
    displayStats(root.querySelector(".explore-kpis"), saleSummary(visible), true);
    root.querySelector("#explore-empty").hidden = visible.length !== 0;
    updateTable(citySummaries(visible));
    highlightMap(state.place, narrowed);
    const place = model.places.get(state.place);
    root.querySelector("#selected-map-place").textContent = place ?? "All places";
    chip.hidden = !place;
    chip.querySelector("span").textContent = place ? `Filtered by: ${place}` : "";
    if (place) chip.setAttribute("aria-label", `Filtered by: ${place}. Remove place filter`);
    drawComparison();

    const url = writeExploreFilters(new URL(location.href), state);
    if (url.href !== location.href) history.replaceState(history.state, "", url);
    url.hash = "explore";
    link.href = url.href;
  }

  for (const select of selects) {
    select.value = state[select.name];
    select.addEventListener("change", () => {
      state[select.name] = select.value;
      render();
    });
  }

  const updateRange = setupPriceRangeControl(root.querySelector("#explore-price-range"), (min, max) => {
    state.min = min;
    state.max = max;
    render();
  }, { prefix: "explore", initial: [state.min, state.max] });

  function restore(next) {
    state = next;
    for (const select of selects) select.value = state[select.name];
    updateRange(state.min, state.max);
    render();
  }

  root.querySelector("#explore-reset").addEventListener("click", () => restore({ ...defaults }));
  window.addEventListener("popstate", () => restore(readExploreFilters(new URLSearchParams(location.search), model)));
}
