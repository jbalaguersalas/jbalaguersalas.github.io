// PaySecure card: the popup replay (js/paysecure-demo.js) and its place in the project filters.
import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 1440, height: 900 } });

test("with reduced motion the PaySecure popup shows its final state", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("#paysecure").scrollIntoViewIfNeeded();

  await expect(page.locator(".ps-count b")).toHaveText("23");
  await expect(page.locator(".ps-row")).toHaveCount(4);
  await expect(page.locator(".ps-row-pay")).toBeVisible();
  await expect(page.locator(".ps-alert")).toBeVisible();
});

test("the PaySecure popup replays when it scrolls into view", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const count = page.locator(".ps-count b");
  const badge = page.locator(".ps-icon b"); // the number on the toolbar icon
  const notice = page.locator(".ps-alert");

  // Before it reaches the screen the replay is reset: counter at 0, notice hidden
  await expect(count).toHaveText("0");
  await expect(badge).toHaveText("0");
  await expect(notice).toHaveCSS("opacity", "0");

  await page.locator("#paysecure").scrollIntoViewIfNeeded();
  await expect(count).toHaveText("23", { timeout: 5000 });
  await expect(badge).toHaveText("23"); // both counters move together
  await expect(notice).toHaveCSS("opacity", "1", { timeout: 5000 });
});

test("the JavaScript filter keeps the PaySecure card", async ({ page }) => {
  await page.goto("/");
  await page.locator('.filter[data-filter="javascript"]').click();
  await expect(page.locator("#paysecure")).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the popup fills the panel and the browser behind it hides", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.locator("#paysecure").scrollIntoViewIfNeeded();
    await expect(page.locator(".ps-browser")).toBeHidden();
    const notice = page.locator(".ps-alert");
    await notice.scrollIntoViewIfNeeded();
    await expect(notice).toBeVisible();
  });
});
