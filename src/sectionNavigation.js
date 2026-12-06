const layout = document.querySelector(".report-layout");
const rail = document.querySelector("#section-rail");
const navigation = document.querySelector("#section-navigation");
const collapseButton = document.querySelector("#section-collapse");
const openButton = document.querySelector("#section-open");
const closeButton = document.querySelector("#section-close");
const drawer = document.querySelector("#section-drawer");
const report = document.querySelector("#report");
const desktop = matchMedia("(min-width: 1024px)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const links = new Map([...navigation.querySelectorAll("a")].map(link => [link.hash, link]));
const targets = [...report.querySelectorAll(":scope > section, [data-section-anchor]")];
let activeLink;
let pendingUpdate = false;

function scrollBehavior() {
  return reducedMotion.matches ? "auto" : "smooth";
}

function keepActiveLinkVisible(behavior = scrollBehavior()) {
  if (!activeLink || !navigation.clientHeight) return;
  const viewport = navigation.getBoundingClientRect();
  const link = activeLink.getBoundingClientRect();
  const offset = link.top < viewport.top ? link.top - viewport.top - 4
    : link.bottom > viewport.bottom ? link.bottom - viewport.bottom + 4 : 0;
  if (offset) navigation.scrollBy({ top: offset, behavior });
}

function setCurrent(hash) {
  const link = links.get(hash);
  if (!link || link === activeLink) return;
  activeLink?.removeAttribute("aria-current");
  activeLink = link;
  link.setAttribute("aria-current", "location");
  keepActiveLinkVisible();
}

function updateCurrentSection() {
  pendingUpdate = false;
  if (report.hidden) return;
  // Allow a small reading area above the activation line.
  const line = Math.min(window.innerHeight / 5, 96);
  let current = targets[0];
  for (const target of targets) {
    if (target.getBoundingClientRect().top > line) break;
    current = target;
  }
  const root = document.scrollingElement;
  if (root.scrollTop + root.clientHeight >= root.scrollHeight - 2) current = targets.at(-1);
  setCurrent(`#${current.id}`);
}

function scheduleUpdate() {
  if (pendingUpdate) return;
  pendingUpdate = true;
  requestAnimationFrame(updateCurrentSection);
}

const observer = new IntersectionObserver(scheduleUpdate, { rootMargin: "0px 0px -80% 0px" });
targets.forEach(target => observer.observe(target));
// A jump can skip a short heading between observer samples.
window.addEventListener("scroll", scheduleUpdate, { passive: true });

function closeDrawer() {
  drawer.close();
  openButton.setAttribute("aria-expanded", "false");
}

function syncLayout() {
  const previousFocus = document.activeElement;
  if (desktop.matches) {
    if (drawer.open) closeDrawer();
    rail.append(navigation);
  } else {
    drawer.append(navigation);
  }
  navigation.hidden = desktop.matches && layout.hasAttribute("data-sections-collapsed");
  openButton.hidden = desktop.matches;
  collapseButton.hidden = !desktop.matches;
  if (previousFocus === openButton || drawer.contains(previousFocus) || navigation.contains(previousFocus) || previousFocus === collapseButton) {
    (desktop.matches ? collapseButton : openButton).focus({ preventScroll: true });
  }
  keepActiveLinkVisible("auto");
  scheduleUpdate();
}

collapseButton.addEventListener("click", () => {
  const collapsed = layout.toggleAttribute("data-sections-collapsed");
  navigation.hidden = collapsed;
  collapseButton.setAttribute("aria-expanded", String(!collapsed));
  collapseButton.setAttribute("aria-label", collapsed ? "Expand sections" : "Collapse sections");
  keepActiveLinkVisible("auto");
  scheduleUpdate();
});

openButton.addEventListener("click", () => {
  drawer.showModal();
  openButton.setAttribute("aria-expanded", "true");
  keepActiveLinkVisible("auto");
});
closeButton.addEventListener("click", closeDrawer);
drawer.addEventListener("cancel", event => {
  event.preventDefault();
  closeDrawer();
});
drawer.addEventListener("click", event => {
  if (event.target !== drawer) return;
  const bounds = drawer.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right) closeDrawer();
});

navigation.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target || report.hidden) return;
  event.preventDefault();
  const url = new URL(location.href);
  if (url.hash !== link.hash) {
    url.hash = link.hash;
    history.pushState(history.state, "", url);
  }
  if (drawer.open) closeDrawer();
  const heading = target.matches("section") ? target.querySelector("h2") : target;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
});

desktop.addEventListener("change", syncLayout);
syncLayout();
