// The navbar marks the section crossing the middle of the screen, and none while in the hero.
import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 1440, height: 900 } });

// Scroll so the top of a section sits at this fraction of the screen height
const placeSectionTop = (page, id, fraction) => page.evaluate(([id, fraction]) => {
  const top = globalThis.document.getElementById(id).getBoundingClientRect().top + globalThis.scrollY;
  globalThis.scrollTo(0, top - globalThis.innerHeight * fraction);
}, [id, fraction]);

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
});

test("the section in view is marked, and none once back in the hero", async ({ page }) => {
  const current = page.locator(".navbar-links a.is-current");
  await placeSectionTop(page, "sobre-mi", 0.3); // well past the middle line
  await expect(current).toHaveAttribute("href", "#sobre-mi");

  await page.evaluate(() => globalThis.scrollTo(0, 0));
  await expect(current).toHaveCount(0);
});

test("on the border between two sections only the lower one is marked", async ({ page }) => {
  const current = page.locator(".navbar-links a.is-current");
  await placeSectionTop(page, "sobre-mi", 0.47); // the border inside the middle line: both sections cross it
  await expect(current).toHaveAttribute("href", "#sobre-mi");
  await expect(current).toHaveCount(1);
});
