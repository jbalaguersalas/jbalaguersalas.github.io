import { $, $$ } from "./dom.js";

export function setupNavbar() {
  const navbar = $(".navbar");
  let lastY = scrollY;
  addEventListener("scroll", () => {
    navbar.classList.toggle("is-hidden", scrollY > lastY && scrollY > 300);
    navbar.classList.toggle("is-solid", scrollY > 80);
    lastY = scrollY;
  }, { passive: true });

  const links = $$(".navbar-links a");
  const inView = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => (entry.isIntersecting ? inView.add(`#${entry.target.id}`) : inView.delete(`#${entry.target.id}`)));
    // on the border both sections cross the middle: mark the lower one
    const current = links.filter((link) => inView.has(link.getAttribute("href"))).pop();
    links.forEach((link) => link.classList.toggle("is-current", link === current));
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((link) => { const section = $(link.getAttribute("href")); if (section) observer.observe(section); });
}
