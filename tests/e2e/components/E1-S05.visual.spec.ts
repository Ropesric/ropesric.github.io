// E1-S05 visual: /dev/components, day and night. Linux CI baselines only (one renderer); skip when baseline missing.
import { existsSync } from "node:fs";
import { test, expect, settle, freezeMotion } from "../fixtures";

for (const t of ["day", "night"] as const) {
  test(`components gallery ${t}`, async ({ page, meta }) => {
    const offMatrix = meta.smoke || ![390, 1440].includes(meta.width) || meta.theme !== "day";
    test.skip(offMatrix, "visuals run on chromium-1440-day and chromium-390-day only");
    test.skip(process.platform !== "linux", "visuals run on Linux CI only (one renderer)");
    const baseline = test.info().snapshotPath(`dev-components-${t}.png`);
    test.skip(!existsSync(baseline), "Linux baseline not built yet");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/dev/components");
    await settle(page);
    await page.evaluate((th) => (document.documentElement.dataset.theme = th), t);
    await freezeMotion(page);
    await expect(page).toHaveScreenshot(`dev-components-${t}.png`, {
      fullPage: true,
      animations: "disabled",
    });
  });
}
