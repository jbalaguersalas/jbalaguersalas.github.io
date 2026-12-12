// Lint rules for the JavaScript in this site. Kept small: they catch real mistakes, not style.
import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["vendor/**", "node_modules/**", "playwright-report/**", "test-results/**"] },
  js.configs.recommended,
  {
    // Code that runs in the browser. gsap, ScrollTrigger and Lenis come from vendor/ (loaded with <script>)
    files: ["script.js", "boot.js"],
    languageOptions: {
      globals: { ...globals.browser, gsap: "readonly", ScrollTrigger: "readonly", Lenis: "readonly" },
    },
  },
  {
    // Code that runs in Node (build script, tests, configs)
    files: ["tools/**/*.mjs", "tests/**/*.{js,mjs}", "*.config.js", "eslint.config.js"],
    languageOptions: { globals: globals.node },
  },
];
