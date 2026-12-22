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

test("a late main.js doesn't replay the hero entrance", async ({ page }) => {
  // boot.js shows the page by itself after 2 seconds
  await page.route("**/js/main.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await route.continue();
  });
  await page.goto("/");

  await expect(page.locator("html")).toHaveClass(/\bready\b/);
  // GSAP would write inline styles to hide them before animating
  await expect(page.locator(".letter-inner").first()).not.toHaveAttribute("style");
  await expect(page.locator(".hero-row p").first()).not.toHaveAttribute("style");
});

test("a GitHub API error shows a message instead of the activity", async ({ page }) => {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ status: 403, body: "{}" }));
  await page.goto("/");

  await expect(page.locator("#activity")).toContainText("no puedo cargar mi actividad");
});

test("a Render 502 doesn't say the API is online", async ({ page }) => {
  await page.route("https://*.onrender.com/**", (route) => route.fulfill({ status: 502, body: "" }));
  await page.goto("/");

  for (const card of await page.locator("[data-wake-url]").all()) {
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator(".panel-badge")).toHaveText("API en Render");
  }
});

test("the progress bolt stops drawing when the page is still and restarts on scroll", async ({ page }) => {
  await page.addInitScript(() => {
    const context = globalThis.CanvasRenderingContext2D.prototype;
    const clearRect = context.clearRect;
    globalThis.boltFrames = 0;
    context.clearRect = function (...args) {
      if (this.canvas.classList.contains("progress")) globalThis.boltFrames++;
      return clearRect.apply(this, args);
    };
  });
  await page.goto("/");
  const frames = () => page.evaluate(() => globalThis.boltFrames);
  const framesInAWhile = async () => {
    const before = await frames();
    await page.waitForTimeout(200);
    return (await frames()) - before;
  };

  await expect.poll(framesInAWhile, { timeout: 10_000 }).toBe(0);
  const stopped = await frames();
  await page.evaluate(() => globalThis.scrollTo(0, 2000));
  await expect.poll(frames).toBeGreaterThan(stopped + 5);
});

test("screen readers hear the activity error, not the whole list", async ({ page }) => {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ status: 403, body: "{}" }));
  await page.goto("/");

  await expect(page.locator("#activity-status")).toHaveText("Ahora mismo no puedo cargar mi actividad.");
  await expect(page.locator("#activity")).not.toHaveAttribute("aria-live");
});

test("filtering announces how many projects are left", async ({ page }) => {
  await page.goto("/");
  const status = page.locator("#filter-status");
  await expect(status).toBeEmpty();

  const backend = page.locator('.filter[data-filter="backend"]');
  await backend.click();
  await expect(status).toHaveText(`${await backend.locator("sup").textContent()} proyectos`);
});
