// Theme button: switches between dark and light, remembers the choice and follows the system the first time.
import { test, expect } from "@playwright/test";

const html = (page) => page.locator("html");
const button = (page) => page.locator(".theme-toggle");

test("dark by default when the system has no preference for light", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(html(page)).not.toHaveAttribute("data-theme", "light");
  await expect(button(page)).toHaveAttribute("aria-label", "Cambiar a tema claro");
});

test("follows a light system setting on the first visit", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(html(page)).toHaveAttribute("data-theme", "light");
});

test("the button switches the theme and the choice survives a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  await button(page).click();
  await expect(html(page)).toHaveAttribute("data-theme", "light");
  await expect(button(page)).toHaveAttribute("aria-label", "Cambiar a tema oscuro");

  await page.reload();
  await expect(html(page)).toHaveAttribute("data-theme", "light");

  // Back to dark: the saved choice beats a light system setting
  await button(page).click();
  // The change runs inside a view transition, so wait for it before reloading
  await expect(html(page)).not.toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  await expect(html(page)).not.toHaveAttribute("data-theme", "light");
});

test("switching the theme tells the canvas animations to read their colours again", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const fired = page.evaluate(() => new Promise((resolve) => globalThis.document.addEventListener("themechange", () => resolve(true), { once: true })));
  await button(page).click();
  expect(await fired).toBe(true);
});

test("the page still works when the browser blocks storage", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => {
    Object.defineProperty(globalThis, "localStorage", { get: () => { throw new DOMException("blocked", "SecurityError"); } });
  });
  await page.goto("/");
  await button(page).click();
  await expect(html(page)).toHaveAttribute("data-theme", "light");
  expect(errors).toEqual([]);
});

