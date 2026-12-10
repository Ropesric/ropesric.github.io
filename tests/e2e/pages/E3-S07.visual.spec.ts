// E3-S07 visual: /city full page at 390/834/1440/1920, day and night, reduced motion.
// Linux CI baselines only (one renderer); skip when the baseline is missing.
import { existsSync } from "node:fs";
import { test, expect, settle, freezeMotion } from "../fixtures";

test("city banner full page", async ({ page, meta }) => {
  test.skip(meta.smoke === true, "visuals run on the width and theme projects only");
  test.skip(process.platform !== "linux", "visuals run on Linux CI only (one renderer)");
  const file = `city-banner-${meta.width}-${meta.theme}.png`;
  test.skip(!existsSync(test.info().snapshotPath(file)), "Linux baseline not built yet");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/city");
  await settle(page);
  await freezeMotion(page);
  await expect(page).toHaveScreenshot(file, { fullPage: true, animations: "disabled" });
});
