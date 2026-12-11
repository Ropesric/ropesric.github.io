// E4-S02 visual: Home with the parked car, plus viewport shots at the hero, each stop, the tunnel exit
// and the parked car, per width and theme. Linux CI baselines only (one renderer); skip when missing.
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

// Scroll points as fractions of the scrollable height. Stops are measured from the page, not guessed.
const shots = ["hero", "stop-1", "stop-2", "stop-3", "tunnel-exit", "parked"] as const;

for (const shot of shots) {
  test(`road viewport shot: ${shot}`, async ({ page, meta }) => {
    test.skip(meta.smoke === true, "visuals run on the width and theme projects only");
    test.skip(process.platform !== "linux", "visuals run on Linux CI only (one renderer)");
    const file = `home-road-${shot}-${meta.width}-${meta.theme}.png`;
    test.skip(!existsSync(test.info().snapshotPath(file)), "Linux baseline not built yet");
    await page.goto("/");
    await settle(page);
    const y = await page.evaluate((name) => {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (name === "hero") return 0;
      if (name === "parked") return max;
      const stops = [...document.querySelectorAll<HTMLElement>(".home-stops > div")];
      if (name.startsWith("stop-")) {
        const el = stops[Number(name.slice(5)) - 1];
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        return Math.min(max, Math.max(0, r.top + scrollY + r.height / 2 - innerHeight / 2));
      }
      const portal = document.querySelector(".drive-road__portal")!.getBoundingClientRect();
      return Math.min(max, Math.max(0, portal.top + scrollY + portal.height / 2 - innerHeight / 2));
    }, shot);
    await page.evaluate((v) => scrollTo(0, v), y);
    await page.waitForTimeout(250);
    await freezeMotion(page);
    await expect(page).toHaveScreenshot(file, { animations: "disabled" });
  });
}
