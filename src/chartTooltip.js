let activeTooltip;

function hideTooltip(tooltip) {
  tooltip.node.hidden = true;
  tooltip.onVisibilityChange?.(false);
  if (activeTooltip === tooltip) activeTooltip = undefined;
}

function showTooltip(tooltip) {
  if (activeTooltip && activeTooltip !== tooltip) hideTooltip(activeTooltip);
  tooltip.node.hidden = false;
  tooltip.onVisibilityChange?.(true);
  activeTooltip = tooltip;
}

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && activeTooltip) hideTooltip(activeTooltip);
});

export function resetChartTooltip(chart) {
  if (activeTooltip && chart.contains(activeTooltip.node)) hideTooltip(activeTooltip);
}

export function addChartTooltip(region, trigger, id, text, onVisibilityChange) {
  const node = document.createElement("div");
  node.className = "chart-tooltip";
  node.textContent = text;
  node.id = id;
  node.setAttribute("role", "tooltip");
  node.hidden = true;
  trigger.setAttribute("aria-describedby", id);
  region.append(node);

  const tooltip = { node, onVisibilityChange };
  region.addEventListener("pointerenter", event => {
    if (event.pointerType !== "touch") showTooltip(tooltip);
  });
  region.addEventListener("pointerleave", () => {
    if (document.activeElement !== trigger) hideTooltip(tooltip);
  });
  trigger.addEventListener("focus", () => showTooltip(tooltip));
  trigger.addEventListener("blur", () => hideTooltip(tooltip));
  trigger.addEventListener("click", () => {
    trigger.focus({ preventScroll: true });
    showTooltip(tooltip);
  });
}
