import { root, reducedMotion, cssVar, $ } from "./dom.js";

export function setupThemeToggle() {
  const button = $(".theme-toggle");
  if (!button) return;
  const isLight = () => root.dataset.theme === "light";
  const sync = () => {
    button.setAttribute("aria-label", isLight() ? "Cambiar a tema oscuro" : "Cambiar a tema claro");
    const themeColor = $('meta[name="theme-color"]');
    if (themeColor) themeColor.content = cssVar("--bg");
  };
  sync();
  const toggle = () => {
    if (isLight()) root.removeAttribute("data-theme");
    else root.dataset.theme = "light";
    try { localStorage.setItem("theme", isLight() ? "light" : "dark"); } catch { /* storage blocked: the theme still changes, it just isn't remembered */ }
    sync();
    document.dispatchEvent(new Event("themechange"));
  };
  button.addEventListener("click", () => {
    if (document.startViewTransition && !reducedMotion) document.startViewTransition(toggle);
    else toggle();
  });
}
