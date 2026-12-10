// E1-S06 visual: header at 390/834/1440/1920 and footer at 390/1440, day and night.
// Linux CI baselines only (one renderer); skip when the baseline is missing.
import { existsSync } from "node:fs";
import { test, expect, settle, freezeMotion } from "../fixtures";

const parts = [
  { name: "header", selector: "header.site-header", widths: [390, 834, 1440, 1920] },
  { name: "footer", selector: "footer.site-footer", widths: [390, 1440] },
];

for (const p of parts) {
  for (const t of ["day", "night"] as const) {
    test(`${p.name} ${t}`, async ({ page, meta }) => {
      const offMatrix = meta.smoke || !p.widths.includes(meta.width) || meta.theme !== t;
      test.skip(offMatrix, "visuals run on the matching width and theme project only");
      test.skip(process.platform !== "linux", "visuals run on Linux CI only (one renderer)");
      const file = `${p.name}-${t}.png`;
      test.skip(!existsSync(test.info().snapshotPath(file)), "Linux baseline not built yet");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await settle(page);
      await page.evaluate((th) => (document.documentElement.dataset.theme = th), t);
      await freezeMotion(page);
      await expect(page.locator(p.selector)).toHaveScreenshot(file, { animations: "disabled" });
    });
  }
}
