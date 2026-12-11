// E4-S02 visual: Home full page with the car parked (reduced motion), per width and theme.
// Linux CI baselines only (one renderer); skip when the baseline is missing.
import { existsSync } from "node:fs";
import { test, expect, settle, freezeMotion } from "../fixtures";

test("home with the parked car, full page", async ({ page, meta }) => {
  test.skip(meta.smoke === true, "visuals run on the width and theme projects only");
  test.skip(process.platform !== "linux", "visuals run on Linux CI only (one renderer)");
  const file = `home-road-${meta.width}-${meta.theme}.png`;
  test.skip(!existsSync(test.info().snapshotPath(file)), "Linux baseline not built yet");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await settle(page);
  await freezeMotion(page);
  await expect(page).toHaveScreenshot(file, { fullPage: true, animations: "disabled" });
});
