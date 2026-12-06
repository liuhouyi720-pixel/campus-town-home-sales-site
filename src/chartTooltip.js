let activeTooltip;
let frame;
const gap = 12;

function positionTooltip(tooltip) {
  const { node, point, trigger, size } = tooltip;
  const anchor = point ?? trigger.getBoundingClientRect();
  const x = point ? anchor.x + gap : anchor.left + anchor.width / 2 - size.width / 2;
  const y = point ? anchor.y + gap : anchor.bottom + gap;
  const clamp = (value, maximum) => Math.max(gap, Math.min(maximum - gap, value));
  node.style.transform = `translate3d(${clamp(x, innerWidth - size.width)}px, ${clamp(y, innerHeight - size.height)}px, 0)`;
}

function hideTooltip(tooltip) {
  tooltip.node.hidden = true;
  tooltip.onVisibilityChange?.(false);
  if (activeTooltip === tooltip) {
    cancelAnimationFrame(frame);
    frame = undefined;
    activeTooltip = undefined;
  }
}

function showTooltip(tooltip, point) {
  if (activeTooltip && activeTooltip !== tooltip) hideTooltip(activeTooltip);
  tooltip.point = point;
  if (activeTooltip !== tooltip) {
    tooltip.node.hidden = false;
    tooltip.size = tooltip.node.getBoundingClientRect();
    tooltip.onVisibilityChange?.(true);
    activeTooltip = tooltip;
  }
  positionTooltip(tooltip);
}

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && activeTooltip) hideTooltip(activeTooltip);
});
window.addEventListener("scroll", () => {
  if (!activeTooltip) return;
  const { point, region, trigger } = activeTooltip;
  if (point && region.contains(document.elementFromPoint(point.x, point.y))) return;
  const bounds = trigger.getBoundingClientRect();
  if (trigger === document.activeElement && bounds.bottom > 0 && bounds.top < innerHeight) {
    showTooltip(activeTooltip);
  } else {
    hideTooltip(activeTooltip);
  }
}, { passive: true });
window.addEventListener("resize", () => {
  if (activeTooltip) {
    activeTooltip.size = activeTooltip.node.getBoundingClientRect();
    positionTooltip(activeTooltip);
  }
});

export function resetChartTooltip(chart) {
  if (activeTooltip && chart.contains(activeTooltip.node)) hideTooltip(activeTooltip);
}

export function addChartTooltip(region, trigger, id, text, onVisibilityChange, parent = region) {
  const node = document.createElement("div");
  node.className = "chart-tooltip";
  node.id = id;
  node.setAttribute("role", "tooltip");
  node.hidden = true;
  trigger.setAttribute("aria-describedby", id);
  parent.append(node);

  const tooltip = { node, region, trigger, onVisibilityChange };
  let currentText;
  function updateText(nextText) {
    if (currentText === nextText) return;
    currentText = nextText;
    const [heading, ...details] = nextText.split(" · ");
    const title = document.createElement("strong");
    title.textContent = heading;
    node.replaceChildren(title);
    for (const detail of details) {
      const line = document.createElement("span");
      line.textContent = detail;
      node.append(" · ", line);
    }
    if (activeTooltip === tooltip) {
      tooltip.size = node.getBoundingClientRect();
      positionTooltip(tooltip);
    }
  }
  updateText(text);

  const pointer = event => ({ x: event.clientX, y: event.clientY });
  region.addEventListener("pointerenter", event => {
    if (event.pointerType !== "touch") showTooltip(tooltip, pointer(event));
  });
  region.addEventListener("pointermove", event => {
    if (activeTooltip !== tooltip || event.pointerType === "touch") return;
    tooltip.point = pointer(event);
    frame ??= requestAnimationFrame(() => {
      frame = undefined;
      if (activeTooltip === tooltip) positionTooltip(tooltip);
    });
  });
  region.addEventListener("pointerleave", () => {
    if (activeTooltip !== tooltip) return;
    if (document.activeElement === trigger) showTooltip(tooltip);
    else hideTooltip(tooltip);
  });
  trigger.addEventListener("focus", () => showTooltip(tooltip));
  trigger.addEventListener("blur", () => hideTooltip(tooltip));
  trigger.addEventListener("click", event => {
    trigger.focus({ preventScroll: true });
    showTooltip(tooltip, event.detail && event.pointerType !== "touch" ? pointer(event) : undefined);
  });
  return updateText;
}
