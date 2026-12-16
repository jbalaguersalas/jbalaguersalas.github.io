// The project counters and the exercise list.
import { test, expect } from "@playwright/test";

// Without JavaScript the numbers written in index.html are what people see: they must be right
test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the filter counters in the HTML match the projects", async ({ page }) => {
    await page.goto("/");
    const counts = await page.evaluate(() => {
      const projects = [...globalThis.document.querySelectorAll(".project")];
      return [...globalThis.document.querySelectorAll(".filter")].map((filter) => {
        const tag = filter.dataset.filter;
        const real = tag === "all" ? projects.length : projects.filter((p) => p.dataset.tags.split(" ").includes(tag)).length;
        return { tag, written: Number(filter.querySelector("sup").textContent), real };
      });
    });
    for (const { tag, written, real } of counts) expect(written, `filter "${tag}"`).toBe(real);
  });
});

test("the exercise rows filter like the cards and keep their links", async ({ page }) => {
  await page.goto("/");
  const rows = page.locator(".more-item");
  await expect(rows).toHaveCount(3);
  for (const row of await rows.all()) await expect(row).toHaveAttribute("href", /^https:\/\/github\.com\/jbalaguersalas\//);

  await page.locator('.filter[data-filter="backend"]').click();
  await expect(rows.first()).toBeHidden();
  await expect(page.locator(".wand-card")).toBeHidden();
  await expect(page.locator(".grid-title-more")).toBeHidden(); // no exercise is backend: the group title hides too
});

// A title link covers its whole card: if the card isn't its box, it would steal clicks from other cards
test("cards with a stretched title link contain it", async ({ page }) => {
  await page.goto("/");
  const positions = await page.locator(".project:has(.project-link)").evaluateAll((cards) => cards.map((card) => globalThis.getComputedStyle(card).position));
  expect(positions.length).toBeGreaterThan(0);
  for (const position of positions) expect(position).toBe("relative");
});
