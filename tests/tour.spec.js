import { test, expect, devices } from "@playwright/test";

test.use({ ...devices["Pixel 7"] });

const readShift = (image) => image.evaluate((img) => {
  const matrix = new globalThis.DOMMatrix(globalThis.getComputedStyle(img).transform);
  const firstStop = img.dataset.tour ? Number(img.dataset.tour.split(" ")[0]) * img.offsetHeight : 0;
  return { y: -matrix.m42, firstStop };
});

test("on a phone the Furniro screenshot stops at its first section when scrolled into view", async ({ page }) => {
  await page.goto("/");
  const image = page.locator('.panel-shot img[src="img/furniro.webp"]');
  await image.scrollIntoViewIfNeeded();
  await page.evaluate(() => globalThis.scrollBy(0, 150));

  // The pause lasts 1.4 s: check every 100 ms so a slow machine can't skip past it.
  await expect.poll(async () => {
    const { y, firstStop } = await readShift(image);
    return Math.abs(y - firstStop);
  }, { timeout: 8000, intervals: [100] }).toBeLessThan(2);
});

test("on a phone tapping a screenshot that already fits doesn't move it", async ({ page }) => {
  await page.goto("/");
  const image = page.locator('.panel-shot img[src="img/rastro.jpg"]');
  await image.scrollIntoViewIfNeeded();
  await image.tap({ force: true }); // the panel is aria-hidden: tap it anyway, as a finger would
  await page.waitForTimeout(500);
  expect((await readShift(image)).y).toBeCloseTo(0);
});
