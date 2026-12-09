// WCAG 2.2 AA with axe — zero serious/critical issues, every route, every width, both themes.
import AxeBuilder from "@axe-core/playwright";
import { test, expect, ROUTES, settle } from "./fixtures";

for (const route of ROUTES) {
  test(`a11y ${route}`, async ({ page }) => {
    await page.goto(route);
    await settle(page);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const bad = violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) — ${v.help}`);
    expect(bad).toEqual([]);
  });
}
