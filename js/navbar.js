// Navbar: hides when scrolling down and marks the current section.

import { $, $$ } from "./dom.js";

/* ---------- Navbar: hides when scrolling down, comes back up; marks the current section ---------- */
export function setupNavbar() {
  const navbar = $(".navbar");
  let lastY = scrollY;
  addEventListener("scroll", () => {
    navbar.classList.toggle("is-hidden", scrollY > lastY && scrollY > 300);
    navbar.classList.toggle("is-solid", scrollY > 80);
    lastY = scrollY;
  }, { passive: true });

  const links = $$(".navbar-links a");
  // Sections crossing the middle of the screen. Back in the hero there is none, so no link stays marked
  const inView = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => (entry.isIntersecting ? inView.add(`#${entry.target.id}`) : inView.delete(`#${entry.target.id}`)));
    // On the border between two sections both cross the middle: mark only the lower one
    // (the links are in the same order as the sections, so that's the last one)
    const current = links.filter((link) => inView.has(link.getAttribute("href"))).pop();
    links.forEach((link) => link.classList.toggle("is-current", link === current));
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((link) => { const section = $(link.getAttribute("href")); if (section) observer.observe(section); });
}
