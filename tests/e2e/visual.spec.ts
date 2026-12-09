// Visual regression: every route × 4 widths × day/night, motion frozen.
// Baselines = the first build approved against design/boards/. Update ONLY when a brief says the design changed:
//   pnpm exec playwright test tests/e2e/visual.spec.ts --update-snapshots
import { existsSync } from "node:fs";
import { test, expect, ROUTES, settle, freezeMotion, slug } from "./fixtures";

for (const route of ROUTES) {
  test(`visual ${route}`, async ({ page, meta }, testInfo) => {
    test.skip(!!meta.smoke, "visuals run on the Chromium matrix only");
    // Baselines are the first build approved against design/boards/. Until that approved build is committed there is
    // nothing to compare to, and we never auto-create one: skip when the baseline file is missing.
    const noBaseline = !existsSync(testInfo.snapshotPath(`${slug(route)}.png`));
    test.skip(noBaseline, "approved baseline not built yet");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(route);
    await settle(page);
    await freezeMotion(page);
    await expect(page).toHaveScreenshot(`${slug(route)}.png`, {
      fullPage: true,
      mask: [page.locator("[data-visual-mask]")],
    });
  });
}
