// Project cards: code panels, filters, tech chips and waking the Render APIs.

import { animate, scrollToEl, NEW_TAB_TEXT, $, $$ } from "./dom.js";

export const projects = $$(".project");
const filters = $$(".filter");
const isVisible = (project) => !project.classList.contains("is-hidden");
const tagsOf = (project) => project.dataset.tags.split(" ");

/* ---------- Code panels: one span per line, plus the line-scan highlight ---------- */
// Wraps each line of a <pre> in its own span (needed for the scan animation), keeping the colour spans
function splitLines(pre) {
  const lines = [];
  const newLine = () => {
    const line = document.createElement("span");
    line.className = "code-line";
    lines.push(line);
    return line;
  };
  let line = newLine();
  pre.childNodes.forEach((node) => {
    if (node.nodeType !== Node.TEXT_NODE) return line.append(node.cloneNode(true));
    node.textContent.split("\n").forEach((text, index) => {
      if (index) line = newLine();
      line.append(text);
    });
  });
  lines.forEach((item) => { if (!item.textContent) item.textContent = " "; });
  return lines;
}

export function setupCodePanels() {
  $$(".panel pre").forEach((pre) => {
    const scan = document.createElement("span");
    scan.className = "line-scan";
    pre.replaceChildren(scan, ...splitLines(pre));
  });
  $$('a[target="_blank"]').forEach((link) => {
    const note = document.createElement("span");
    note.className = "sr-only";
    note.textContent = NEW_TAB_TEXT;
    link.append(note);
  });
}

/* ---------- Project filters ---------- */
export function setupFilters() {
  const underline = $(".filter-underline");
  const gridTitles = $$(".grid-title");
  const moveUnderline = (button = $(".filter.is-active")) => {
    if (underline && button) underline.style.transform = `translateX(${button.offsetLeft}px) scaleX(${button.offsetWidth / 100})`;
  };
  moveUnderline();
  document.fonts?.ready.then(() => moveUnderline());
  // On mobile the tabs scroll sideways: the fade hint goes away at the end
  const bar = $(".filters");
  bar?.addEventListener("scroll", () => bar.classList.toggle("at-end", bar.scrollLeft + bar.clientWidth >= bar.scrollWidth - 1), { passive: true });
  addEventListener("resize", () => moveUnderline());

  // Counters are computed so they never get out of date when projects are added
  filters.forEach((button) => {
    const tag = button.dataset.filter, count = $("sup", button);
    if (count) count.textContent = tag === "all" ? projects.length : projects.filter((project) => tagsOf(project).includes(tag)).length;
  });

  const applyFilter = (tag) => {
    projects.forEach((project) => project.classList.toggle("is-hidden", tag !== "all" && !tagsOf(project).includes(tag)));
    // A group left without projects hides its title too
    gridTitles.forEach((title) => {
      const grid = title.nextElementSibling;
      title.classList.toggle("is-empty", !!grid && !$$(".project:not(.is-hidden)", grid).length);
    });
  };

  // Fade out, filter, fade in: moving the cards between positions made them overlap mid-way
  let transition = null;
  filters.forEach((button) => button.addEventListener("click", () => {
    filters.forEach((other) => {
      other.classList.toggle("is-active", other === button);
      other.setAttribute("aria-pressed", String(other === button));
    });
    moveUnderline(button);
    const tag = button.dataset.filter;
    if (!animate) return applyFilter(tag);
    // Fast clicks: kill the half-done transition and start from a clean state
    transition?.kill();
    gsap.killTweensOf(projects);
    transition = gsap.to(projects.filter(isVisible), {
      opacity: 0, y: 12, duration: 0.18, ease: "power2.in",
      onComplete: () => {
        applyFilter(tag);
        gsap.set(projects, { clearProps: "opacity,transform" });
        ScrollTrigger.refresh();
        transition = gsap.fromTo(projects.filter(isVisible), { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: "power3.out", clearProps: "opacity,transform" });
      },
    });
  }));
}

/* ---------- Tech chips: click one to highlight the projects that use it (a chip no project uses stays plain text) ---------- */
export function setupTechChips() {
  const uses = (project, tech) => {
    const name = tech.toLowerCase();
    return $$(".chips span", project).some((chip) => chip.textContent.trim().toLowerCase() === name) || tagsOf(project).includes(name);
  };
  let timer;
  const clearHighlight = () => {
    clearTimeout(timer);
    projects.forEach((project) => project.classList.remove("is-highlighted", "is-dimmed"));
  };

  $$(".tech").forEach((chip) => {
    const tech = chip.textContent.trim();
    const count = projects.filter((project) => uses(project, tech)).length;
    if (!count) { // nothing to show: becomes plain text
      const span = document.createElement("span");
      span.className = "tech"; span.textContent = tech;
      return chip.replaceWith(span);
    }
    chip.dataset.n = count;
    const whatToSee = count === 1 ? "el proyecto que la usa" : "los proyectos que la usan";
    // The label starts with the visible text, so screen readers match what sighted users see
    chip.setAttribute("aria-label", `${tech}: ver ${whatToSee}`);
    chip.addEventListener("click", () => {
      const all = $('.filter[data-filter="all"]');
      if (all && !all.classList.contains("is-active")) all.click();
      clearHighlight();
      projects.forEach((project) => project.classList.add(uses(project, tech) ? "is-highlighted" : "is-dimmed"));
      scrollToEl(projects.find((project) => project.classList.contains("is-highlighted")));
      timer = setTimeout(clearHighlight, 5000);
    });
  });
  filters.forEach((filter) => filter.addEventListener("click", clearHighlight));
}

/* ---------- Wake the Render APIs: on the free plan they sleep and take up to a minute to start,
   so each one is pinged when its card first appears on screen. The badge shows how it goes. ---------- */
function wakeApi(project) {
  const badge = $(".panel-badge", project);
  const setBadge = (text, waking) => {
    if (!badge) return;
    badge.textContent = text;
    badge.classList.toggle("is-waking", waking);
  };
  setBadge("Arrancando la demo…", true);
  // no-cors: the status can't be read, only that the server answered (which is what waking it needs)
  fetch(project.dataset.wakeUrl, { mode: "no-cors", cache: "no-store" })
    .then(() => setBadge("En línea", false), () => setBadge("La demo tarda ~1 min", true));
}

export function wakeRenderApis() {
  const cards = $$("[data-wake-url]");
  if (!cards.length) return;
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    observer.unobserve(entry.target);
    wakeApi(entry.target);
  }));
  cards.forEach((card) => observer.observe(card));
}
