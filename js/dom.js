// Shared helpers and flags used by the other modules.
export const root = document.documentElement;
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
export const animate = typeof window.gsap !== "undefined" && !reducedMotion;
const styles = getComputedStyle(root);
export const cssVar = (name) => styles.getPropertyValue(name).trim();
// $ finds the first element that matches a CSS selector; $$ finds all of them, as an array
export const $ = (selector, parent = document) => parent.querySelector(selector);
export const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

export const NEW_TAB_TEXT = " (se abre en otra pestaña)";

// Scrolls an element into view; swapped for Lenis' smooth version when it loads
let scrollImpl = (el) => el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
export const scrollToEl = (el) => scrollImpl(el);
export const setScrollToEl = (fn) => { scrollImpl = fn; };
