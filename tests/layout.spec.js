// Layout checks that are easy to break with a CSS change: the centred menu and the git branch in the left gutter.
import { test, expect } from "@playwright/test";

// From 421px up (on phones the links and the theme button are centred together instead)
for (const width of [600, 920, 1030, 1100, 1440]) {
  test(`the navigation links sit in the centre of the page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const box = await page.locator(".navbar-links").boundingBox();
    expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThanOrEqual(1);
  });
}

// 1536px is a 1920px screen with Windows scaling at 125 %, a very common setup
test("the git branch shows on a 1536px screen without covering the content", async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 860 });
  await page.goto("/");
  await expect(page.locator(".git-branch")).toBeVisible();

  await page.locator("#sobre-mi").scrollIntoViewIfNeeded();
  const label = page.locator(".git-node.is-active .git-label");
  await expect(label).toBeVisible();
  const labelBox = await label.boundingBox();
  // The content starts where the hero's text starts
  const contentLeft = (await page.locator(".hero-row").boundingBox()).x;
  expect(labelBox.x + labelBox.width).toBeLessThan(contentLeft);
});

test("the git branch starts after the ASCII hands and lights each section in order", async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 860 });
  await page.goto("/");
  const branch = page.locator(".git-branch");
  const activeMessage = page.locator(".git-node.is-active .git-msg");
  const scrollTo = (selector, offset = 0) => page.evaluate(([sel, extra]) => {
    const target = globalThis.document.querySelector(sel);
    globalThis.scrollTo(0, target.getBoundingClientRect().top + globalThis.scrollY + extra);
  }, [selector, offset]);

  // While the hands are on screen the branch stays hidden
  await scrollTo(".ascii-band");
  await expect(branch).toHaveCSS("opacity", "0");

  // Once they have gone, it shows and each section lights up its own commit
  await scrollTo("#proyectos", 300);
  await expect(branch).toHaveCSS("opacity", "1");
  await scrollTo("#recorrido");
  await expect(activeMessage).toHaveText("docs: recorrido");

  // At the bottom of the page it has handed over to the contact section
  await page.evaluate(() => globalThis.scrollTo(0, globalThis.document.documentElement.scrollHeight));
  await expect(branch).toHaveCSS("opacity", "0");
});
