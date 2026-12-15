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
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) links.forEach((link) => link.classList.toggle("is-current", link.getAttribute("href") === `#${entry.target.id}`));
  }), { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((link) => { const section = $(link.getAttribute("href")); if (section) observer.observe(section); });
}
