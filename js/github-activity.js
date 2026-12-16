// Latest public GitHub events, cached for 10 minutes per session.

import { animate, NEW_TAB_TEXT, $, $$ } from "./dom.js";

const GITHUB_USER = "jbalaguersalas";
// GitHub only allows 60 requests an hour without a login: keep the answer for 10 minutes
const CACHE_MS = 10 * 60 * 1000;

/* ---------- Live GitHub activity (cached for 10 minutes per session) ---------- */
export function setupGithubActivity() {
  const list = $("#activity");
  if (!list) return;

  const icon = (d) => `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    push: icon('<path d="M8 13V3M4 7l4-4 4 4"/>'),
    merge: icon('<circle cx="4" cy="3.5" r="1.5"/><circle cx="4" cy="12.5" r="1.5"/><circle cx="12" cy="8" r="1.5"/><path d="M4 5v6M4 5c0 3 2 3 6.5 3"/>'),
    pr: icon('<circle cx="4" cy="3.5" r="1.5"/><circle cx="4" cy="12.5" r="1.5"/><circle cx="12" cy="12.5" r="1.5"/><path d="M4 5v6M12 11V6.5c0-1.5-1-2.5-2.5-2.5H7"/>'),
    create: icon('<path d="M8 3v10M3 8h10"/>'),
    other: icon('<circle cx="8" cy="8" r="2"/>'),
  };

  // The icons are our own fixed markup, so turning them into nodes here is safe (a fresh copy per use)
  const makeIcon = (markup) => {
    const template = document.createElement("template");
    template.innerHTML = markup;
    return template.content.firstElementChild;
  };

  // Small helper: a <span> with a class and text inside (the text is never read as HTML)
  const span = (className, text = "") => {
    const node = document.createElement("span");
    node.className = className;
    node.textContent = text;
    return node;
  };

  // Returns [icon, Spanish description] for a GitHub event
  const describe = ({ type, payload = {} }) => {
    switch (type) {
      case "PushEvent": {
        const commits = payload.size || (payload.commits || []).length;
        return [ICONS.push, commits > 1 ? `Subí ${commits} commits a` : "Subí cambios a"];
      }
      case "PullRequestEvent":
        if (payload.action === "merged" || (payload.action === "closed" && payload.pull_request?.merged)) return [ICONS.merge, "Fusioné un pull request en"];
        return [ICONS.pr, payload.action === "opened" ? "Abrí un pull request en" : "Pull request en"];
      case "PullRequestReviewEvent":
        return [ICONS.pr, "Revisé un pull request en"];
      case "IssueCommentEvent":
      case "PullRequestReviewCommentEvent":
        return [ICONS.other, "Comenté en"];
      case "CreateEvent":
        return [ICONS.create, payload.ref_type === "repository" ? "Creé el repositorio" : "Creé una rama en"];
      default:
        return null; // forks, stars, deleted branches...: not worth showing
    }
  };

  // GitHub repo names are "owner/repo". This guard prevents an unexpected API value
  // from ending up as part of a URL or leaking into the DOM in an unexpected way.
  // Starts with alphanumeric to avoid names like ".." or names beginning with a dot.
  const SAFE_REPO = /^[a-zA-Z0-9][\w.-]*\/[a-zA-Z0-9][\w.-]*$/;

  // "hace 3 horas": counts in seconds, then minutes, hours... until the number is small enough.
  // Returns "" if the date string is invalid so it never shows "undefined" on screen.
  const relative = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
  const timeAgo = (date) => {
    let amount = (new Date(date) - Date.now()) / 1000;
    if (!isFinite(amount)) return ""; // guard: bad date from the API → show nothing
    for (const [limit, unit] of [[60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.35, "week"], [12, "month"], [Infinity, "year"]]) {
      if (Math.abs(amount) < limit) return relative.format(Math.round(amount), unit);
      amount /= limit;
    }
    return ""; // should never reach here (Infinity catches everything), but just in case
  };

  // One list item: icon, what happened, repo and time, as a link that opens in a new tab.
  // Every value that comes from the API goes through textContent or a fixed URL prefix,
  // never through innerHTML, so a crafted repo name or event text cannot inject HTML.
  const activityItem = (event) => {
    const [svg, what] = describe(event);
    const repo = event.repo.name.replace(`${GITHUB_USER}/`, "");

    const iconBox = span("activity-icon");
    iconBox.setAttribute("aria-hidden", "true");
    iconBox.append(makeIcon(svg));

    const text = span("activity-text");
    text.append(span("activity-what", what), span("activity-repo", repo), span("activity-when", timeAgo(event.created_at)));

    const link = document.createElement("a");
    link.href = `https://github.com/${event.repo.name}`; // safe: prefix is ours, name passed SAFE_REPO
    link.target = "_blank";
    link.rel = "noopener";
    link.append(iconBox, text, span("sr-only", NEW_TAB_TEXT)); // screen readers hear that it opens a new tab

    const item = document.createElement("li");
    item.append(link);
    return item;
  };

  const fetchCached = async (url, key) => {
    try {
      const cached = JSON.parse(sessionStorage.getItem(key));
      if (cached && Date.now() - cached.t < CACHE_MS) return cached.d;
    } catch { /* no storage */ }
    const response = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error(response.status);
    const data = await response.json();
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch { /* no storage */ }
    return data;
  };

  fetchCached(`https://api.github.com/users/${GITHUB_USER}/events/public?per_page=30`, "gh-events").then((events) => {
    // One entry per (event type, repo), latest four.
    // SAFE_REPO rejects any event whose repo name doesn't look like "owner/repo".
    const latestByKey = new Map();
    for (const event of events) {
      const key = event.type + event.repo.name;
      if (SAFE_REPO.test(event.repo.name) && describe(event) && !latestByKey.has(key)) latestByKey.set(key, event);
    }
    const latest = [...latestByKey.values()].slice(0, 4);
    if (!latest.length) throw new Error("empty");
    list.replaceChildren(...latest.map(activityItem));
    if (animate) gsap.from($$("li", list), { opacity: 0, y: 10, duration: 0.5, stagger: 0.08, ease: "power2.out" });
  }).catch(() => {
    const iconBox = span("activity-icon", "•");
    iconBox.setAttribute("aria-hidden", "true");
    const text = span("activity-text");
    text.append(span("activity-what", "Ahora mismo no puedo cargar mi actividad."), span("activity-when", "Puedes verla en mi perfil de GitHub."));
    const item = document.createElement("li");
    item.append(iconBox, text);
    list.replaceChildren(item);
  });
}
