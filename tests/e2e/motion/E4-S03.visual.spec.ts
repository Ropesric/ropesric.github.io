// E4-S03 visual: the four stops fully revealed, per width and theme. Linux CI baselines only; skip when missing.
import { existsSync } from "node:fs";
import { test, expect, settle, freezeMotion } from "../fixtures";

for (let n = 1; n <= 4; n++) {
  test(`stop ${n} revealed`, async ({ page, meta }) => {
    test.skip(meta.smoke === true, "visuals run on the width and theme projects only");
    // prettier-ignore
    test.skip(![390, 834, 1440, 1920].includes(meta.width), "visuals run on the four board widths only");
    test.skip(process.platform !== "linux", "visuals run on Linux CI only (one renderer)");
    const file = `home-stop-${n}-revealed-${meta.width}-${meta.theme}.png`;
    // prettier-ignore
    test.skip(!existsSync(test.info().snapshotPath(file)), "Linux baseline runs on CI once approved");
    await page.goto("/");
    await settle(page);
    const stop = page.locator('[data-testid="home-stop"]').nth(n - 1);
    await stop.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(500);
    await freezeMotion(page);
    await expect(stop).toHaveScreenshot(file, { animations: "disabled" });
  });
}
