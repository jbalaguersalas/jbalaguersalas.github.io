// What happens when something goes wrong or arrives late, and what the page does while idle.
import { test, expect } from "@playwright/test";

test("a setup that fails doesn't leave the page half done", async ({ page }) => {
  await page.addInitScript(() => {
    globalThis.HTMLCanvasElement.prototype.getContext = () => { throw new Error("no canvas"); };
  });
  await page.goto("/");

  await expect(page.locator("html")).toHaveClass(/\bready\b/);
  // The timeline is set up after the canvas that fails
  await page.locator("#recorrido").scrollIntoViewIfNeeded();
  await expect(page.locator(".timeline-item.is-active")).not.toHaveCount(0);
});
