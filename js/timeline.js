// Timeline rows that light up while scrolling.

import { reducedMotion, $$ } from "./dom.js";

export function setupTimeline() {
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle("is-active", entry.isIntersecting)),
    { rootMargin: "-35% 0px -35% 0px" });
  $$(".timeline-item").forEach((item) => (reducedMotion ? item.classList.add("is-active") : observer.observe(item)));
}
