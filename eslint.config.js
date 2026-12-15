// Lint rules for the JavaScript in this site. Kept small: they catch real mistakes, not style.
import js from "@eslint/js";
import globals from "globals";

// gsap, ScrollTrigger and Lenis come from vendor/ (loaded with <script>)
const browserGlobals = { ...globals.browser, gsap: "readonly", ScrollTrigger: "readonly", Lenis: "readonly" };

export default [
  { ignores: ["vendor/**", "node_modules/**", "playwright-report/**", "test-results/**"] },
  js.configs.recommended,
  {
    // Code that runs in the browser as ES modules (entry point: js/main.js)
    files: ["js/**/*.js"],
    languageOptions: { sourceType: "module", globals: browserGlobals },
  },
  {
    // Classic script that runs before the page is painted
    files: ["boot.js"],
    languageOptions: { globals: browserGlobals },
  },
  {
    // Code that runs in Node (build script, tests, configs)
    files: ["tools/**/*.mjs", "tests/**/*.{js,mjs}", "*.config.js", "eslint.config.js"],
    languageOptions: { globals: globals.node },
  },
];
