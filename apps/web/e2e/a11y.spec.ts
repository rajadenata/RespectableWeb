import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "playwright/test";

test("Halaman publik dan login bebas pelanggaran aksesibilitas serius", async ({ page }) => {
  for (const path of ["/", "/login", "/berita", "/kontak"]) {
    await page.goto(path);
    await expect(page.locator("body")).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const serious = results.violations.filter((item) => item.impact === "critical" || item.impact === "serious");
    expect(serious, `${path}: ${serious.map((item) => `${item.id} (${item.impact})`).join(", ")}`).toHaveLength(0);
  }
});
