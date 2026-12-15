// Smoke test: the home page opens, runs without script errors and its filters work.
import { test, expect } from "@playwright/test";

test("the home page loads without script errors", async ({ page, baseURL }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    // Failed requests to other sites (GitHub, Render) can fail on CI and aren't bugs in the page.
    // Failed files from our own site (js/..., vendor/...) still count as errors.
    // Kaspersky may report CSP warnings that are browser/security issues, not code bugs.
    const url = message.location().url;
    const text = message.text();
    const otherSite = url !== "" && !url.startsWith(baseURL);
    const failedLoad = text.startsWith("Failed to load resource");
    const kasperskyCsp = text.includes("Content Security Policy directive") && text.includes("should be empty");
    if (message.type() === "error" && !(failedLoad && otherSite) && !kasperskyCsp) {
      errors.push(text);
    }
  });

  await page.goto("/");
  await expect(page.locator(".hero-name")).toBeVisible();

  // The filter needs js/projects.js: after clicking, only the matching projects should stay visible
  await page.locator('.filter[data-filter="backend"]').click();
  const expected = Number(await page.locator('.filter[data-filter="backend"] sup').textContent());
  await expect(page.locator(".project:not(.is-hidden)")).toHaveCount(expected);

  expect(errors).toEqual([]);
});

// Fonts are served from this site so visitors' IPs never reach Google
test("fonts load from this site, not from Google", async ({ page }) => {
  const googleRequests = [];
  page.on("request", (request) => {
    if (/googleapis|gstatic/.test(request.url())) googleRequests.push(request.url());
  });

  await page.goto("/");
  const families = await page.evaluate(async () => {
    const { fonts } = globalThis.document;
    await fonts.ready;
    return [...fonts].filter((font) => font.status === "loaded").map((font) => font.family);
  });

  expect(new Set(families)).toEqual(new Set(["Instrument Sans", "Newsreader", "IBM Plex Mono"]));
  expect(googleRequests).toEqual([]);
});
