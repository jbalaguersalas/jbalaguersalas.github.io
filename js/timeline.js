// Months bar in the About card and the timeline rows that light up while scrolling.

import { reducedMotion, $, $$ } from "./dom.js";

/* ---------- Months in the bootcamp, counted from the start so the bar never goes stale ---------- */
export function setupMonths() {
  const list = $(".months");
  if (!list) return;
  const start = new Date(2026, 8), now = new Date(); // September 2026
  const done = Math.max(0, (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth());
  const monthName = new Intl.DateTimeFormat("es", { month: "short" });
  // "sept." -> "Sep"
  const label = (index) => { const name = monthName.format(new Date(2026, 8 + index)).slice(0, 3); return name[0].toUpperCase() + name.slice(1); };
  const month = (className, text) => {
    const item = document.createElement("li");
    item.className = className;
    const name = document.createElement("span");
    name.textContent = text;
    item.append(name);
    return item;
  };
  const items = Array.from({ length: done }, (_, index) => month("done", label(index)));
  list.replaceChildren(...items, month("current", "Ahora"));
  list.style.gridTemplateColumns = `repeat(${done + 1}, minmax(0, 1fr))`;
}

/* ---------- Timeline: the row in the middle of the screen lights up ---------- */
export function setupTimeline() {
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle("is-active", entry.isIntersecting)),
    { rootMargin: "-35% 0px -35% 0px" });
  $$(".timeline-item").forEach((item) => (reducedMotion ? item.classList.add("is-active") : observer.observe(item)));
}
