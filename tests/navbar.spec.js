// The navbar marks the section in the middle of the screen, and none while in the hero.
import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 1440, height: 900 } });

test("no link is marked in the hero, and the section in view is", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const current = page.locator(".navbar-links a.is-current");
  await expect(current).toHaveCount(0);

  await page.locator("#sobre-mi h2").scrollIntoViewIfNeeded();
  await page.evaluate(() => globalThis.scrollBy(0, -200)); // the heading near the middle of the screen
  await expect(current).toHaveCount(1);
  await expect(current).toHaveAttribute("href", "#sobre-mi");

  await page.evaluate(() => globalThis.scrollTo(0, 0));
  await expect(current).toHaveCount(0);
});
