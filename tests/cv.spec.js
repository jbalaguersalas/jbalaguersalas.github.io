import { test, expect } from "@playwright/test";

const A4 = { width: 794, height: 1123 }; // 210 x 297 mm at 96 dpi

// At normal density Linux rounds letter widths and wraps lines that the PDF does not
test.use({ viewport: A4, deviceScaleFactor: 2 });

for (const cv of ["cv", "cv-ats"]) {
  // The page hides what doesn't fit, so extra text would vanish from the PDF without a warning
  test(`${cv}.html fits on one A4 page`, async ({ page }) => {
    await page.emulateMedia({ media: "print" });
    await page.goto(`/cv/${cv}.html`);
    await page.evaluate(() => globalThis.document.fonts.ready);

    const lastTextEnd = await page.locator("p, li, dd").evaluateAll((items) =>
      Math.max(...items.map((item) => item.getBoundingClientRect().bottom)));
    expect(lastTextEnd).toBeLessThan(A4.height - 15);
  });
}
