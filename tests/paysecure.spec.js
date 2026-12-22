import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 1440, height: 900 } });

test("with reduced motion the PaySecure demo shows its final state", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("#paysecure").scrollIntoViewIfNeeded();

  await expect(page.locator(".ps-row")).toHaveCount(4);
  await expect(page.locator(".ps-row-pay")).toBeVisible();
  await expect(page.locator(".ps-alert")).toBeVisible();
});

test("the PaySecure demo replays when it scrolls into view", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const lastRow = page.locator(".ps-row-pay");
  const notice = page.locator(".ps-alert");

  await expect(lastRow).toHaveCSS("opacity", "0");
  await expect(notice).toHaveCSS("opacity", "0");

  await page.locator("#paysecure").scrollIntoViewIfNeeded();
  await expect(lastRow).toHaveCSS("opacity", "1", { timeout: 5000 });
  await expect(notice).toHaveCSS("opacity", "1", { timeout: 5000 });
});

test("the TypeScript filter keeps the PaySecure card", async ({ page }) => {
  await page.goto("/");
  await page.locator('.filter[data-filter="typescript"]').click();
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
