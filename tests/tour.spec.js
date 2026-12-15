// The long Furniro screenshot stops at each section, also on touch screens (no hover there).
import { test, expect, devices } from "@playwright/test";

test.use({ ...devices["Pixel 7"] });

test("on a phone the Furniro screenshot stops at its first section when scrolled into view", async ({ page }) => {
  await page.goto("/");
  const image = page.locator(".panel-shot img[data-tour]");
  await image.scrollIntoViewIfNeeded();
  await page.evaluate(() => globalThis.scrollBy(0, 150)); // well inside the active zone

  const shift = () => image.evaluate((img) => {
    const matrix = new globalThis.DOMMatrix(globalThis.getComputedStyle(img).transform);
    return { y: -matrix.m42, firstStop: Number(img.dataset.tour.split(" ")[0]) * img.offsetHeight };
  });

  // It slides to the first section and waits there instead of going straight to the bottom
  await expect.poll(async () => {
    const { y, firstStop } = await shift();
    return Math.abs(y - firstStop);
  }, { timeout: 4000 }).toBeLessThan(2);
});
