// Accessibility check with axe-core (WCAG 2.1 A and AA) in both themes:
// contrast, names for buttons and links, headings, landmarks...
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const colorScheme of ["dark", "light"]) {
  test(`the page has no accessibility problems in the ${colorScheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" }); // no animations halfway through
    await page.goto("/");

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    // On failure, list each problem with the elements it affects
    const problems = results.violations.map(({ id, help, nodes }) => `${id}: ${help} → ${nodes.map((node) => node.target.join(" ")).join(", ")}`);
    expect(problems).toEqual([]);
  });
}
