// Smoke test: the home page opens and runs without script errors.
import { test, expect } from "@playwright/test";

test("the home page loads without script errors", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    // Requests to other sites (GitHub, Render, Google Fonts) can fail on CI. That's not a bug in the page,
    // so we skip those. Security rule blocks (CSP) and script errors are still caught.
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
      errors.push(message.text());
    }
  });

  await page.goto("/");
  await expect(page.locator(".hero-name")).toBeVisible();

  expect(errors).toEqual([]);
});
