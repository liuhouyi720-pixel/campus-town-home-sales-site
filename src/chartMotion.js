const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const timing = { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
const counterFrames = new WeakMap();

export function animateMetric(node, target, format) {
  const previous = counterFrames.get(node);
  if (previous?.target === target) return;
  if (previous?.frame) cancelAnimationFrame(previous.frame);
  const state = { value: previous?.value ?? target, target };
  counterFrames.set(node, state);

  if (target === null || state.value === null || target === state.value || reducedMotion.matches) {
    state.value = target;
    node.textContent = target === null ? "—" : format(target);
    return;
  }

  const start = performance.now();
  const from = state.value;
  function tick(now) {
    const progress = reducedMotion.matches ? 1 : Math.min((now - start) / timing.duration, 1);
    state.value = progress === 1 ? target : from + (target - from) * (1 - (1 - progress) ** 3);
    node.textContent = format(state.value);
    if (progress < 1) state.frame = requestAnimationFrame(tick);
  }
  state.frame = requestAnimationFrame(tick);
}

export function chartTransition(container, barSelector, dimension) {
  if (reducedMotion.matches || !container.children.length || !container.animate) return () => {};
  const before = new Map();
  const origin = container.getBoundingClientRect().top;
  for (const row of container.children) {
    const bar = row.querySelector(barSelector);
    before.set(row.dataset.motionKey, {
      top: row.getBoundingClientRect().top - origin,
      size: bar?.getBoundingClientRect()[dimension] ?? 0
    });
  }

  return () => {
    const top = container.getBoundingClientRect().top;
    // Measure the final layout before starting animations on the new elements.
    const targets = [...container.children].map(row => {
      const bar = row.querySelector(barSelector);
      const label = dimension === "height" ? row.querySelector(".monthly-count") : null;
      return {
        row, bar, label, top: row.getBoundingClientRect().top - top,
        size: bar?.getBoundingClientRect()[dimension] ?? 0
      };
    });
    for (const target of targets) {
      const prior = before.get(target.row.dataset.motionKey);
      if (prior && Math.abs(prior.top - target.top) > 1) {
        target.row.animate([{ top: `${prior.top - target.top}px` }, { top: "0px" }], timing);
      } else if (!prior) {
        target.row.animate([{ opacity: 0 }, { opacity: 1 }], timing);
      }
      const size = prior?.size ?? 0;
      if (target.bar && Math.abs(size - target.size) > 1) {
        target.bar.animate([{ [dimension]: `${size}px` }, { [dimension]: `${target.size}px` }], timing);
        if (target.label) {
          target.label.animate([{ transform: `translateY(${target.size - size}px)` }, { transform: "none" }], timing);
        }
      }
    }
  };
}
