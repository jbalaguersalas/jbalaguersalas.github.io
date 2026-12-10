// Runs before the page is painted. The "js" class hides the hero until script.js is ready;
// if script.js never gets there (an error, a slow connection), show everything after 2 seconds.
// Its own file and not a <script> in index.html, because the CSP only allows script files.
document.documentElement.classList.add("js");

setTimeout(() => {
  const page = document.documentElement;
  if (!page.classList.contains("ready")) page.classList.remove("js");
}, 2000);
