// Runs before the page is painted. The "js" class hides the hero until js/main.js is ready;
// if js/main.js never gets there (an error, a slow connection), show everything after 2 seconds.
// Its own file and not a <script> in index.html, because the CSP only allows script files.
document.documentElement.classList.add("js");

// The visitor's last choice wins; without one, follow the system setting (dark by default).
// localStorage throws when the browser blocks storage; then there is simply no saved choice.
let savedTheme = null;
try { savedTheme = localStorage.getItem("theme"); } catch { /* storage blocked */ }
const systemLight = matchMedia("(prefers-color-scheme: light)").matches;
if (savedTheme === "light" || (!savedTheme && systemLight)) {
  document.documentElement.setAttribute("data-theme", "light");
}

setTimeout(() => {
  const page = document.documentElement;
  if (!page.classList.contains("ready")) page.classList.remove("js");
}, 2000);
