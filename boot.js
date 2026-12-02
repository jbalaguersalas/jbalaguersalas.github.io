// Runs before anything else (it's loaded in <head> without defer).
// The "js" class hides the hero until script.js has prepared its animations.
// If script.js never gets there (an error, a slow connection), show everything after 2 seconds.
// It lives in its own file, not inside a <script> in index.html, because the page's
// Content-Security-Policy only allows scripts from files on this site.
document.documentElement.classList.add("js");

setTimeout(() => {
  const page = document.documentElement;
  if (!page.classList.contains("ready")) page.classList.remove("js");
}, 2000);
