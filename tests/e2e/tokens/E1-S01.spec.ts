import { existsSync } from "node:fs";
// E1-S01 AC3: data-theme swaps every themed token; day is the default. AC1 = stylelint, AC2 = tests/unit/tokens-contrast.test.ts.
import { readFileSync } from "node:fs";
import { test, expect, settle, freezeMotion } from "../fixtures";

const css = readFileSync("src/styles/tokens.css", "utf8");
const block = (sel: string) => {
  const out: Record<string, string> = {};
  for (const m of css.matchAll(/(^|\n)([^{}\n]+)\{([^}]*)\}/g)) {
    if (m[2].trim() !== sel) continue;
    for (const d of m[3].matchAll(/--([\w-]+):\s*([^;]+);/g))
      out[d[1]] = d[2].replace(/\/\*.*?\*\//g, "").trim();
  }
  return out;
};
const day = block(":root");
const night = block('[data-theme="night"]');
const COLOURS = Object.keys(day).filter((k) =>
  /^(sky-\d|ink|outline|muted|accent|accent-2|on-accent|yellow|lime|green|lilac|glass|glass-edge)$/.test(
    k,
  ),
);

// Resolve each token to a computed colour by painting it on a probe element.
async function read(page: import("@playwright/test").Page, names: string[]) {
  return page.evaluate((ns) => {
    const p = document.createElement("div");
    document.body.appendChild(p);
    const out: Record<string, string> = {};
    for (const n of ns) {
      p.style.color = "";
      p.style.color = `var(--${n})`;
      out[n] = getComputedStyle(p).color;
    }
    p.remove();
    return out;
  }, names);
}
const setTheme = (page: import("@playwright/test").Page, t: string | null) =>
  page.evaluate(
    (v) =>
      v === null
        ? document.documentElement.removeAttribute("data-theme")
        : document.documentElement.setAttribute("data-theme", v),
    t,
  );

test.describe("/dev/tokens theme swap", () => {
  test.beforeEach(async ({ page }) => {
    // No data-theme falls back to the OS setting (E1-S04), so pin the OS to light for the "no attribute = day" asserts.
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/dev/tokens");
    await settle(page);
  });

  test("day is the default and data-theme=day equals it", async ({ page }) => {
    await setTheme(page, null);
    const none = await read(page, COLOURS);
    await setTheme(page, "day");
    expect(await read(page, COLOURS)).toEqual(none);
    expect(COLOURS.length).toBeGreaterThan(10);
    await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  });

  test("night changes every themed token to its night value", async ({ page }) => {
    await setTheme(page, null);
    const before = await read(page, COLOURS);
    await setTheme(page, "night");
    const after = await read(page, COLOURS);
    const themed = COLOURS.filter((k) => k in night);
    expect(themed.length).toBeGreaterThan(8);
    for (const k of themed) {
      if (night[k] === day[k]) continue; // identical value by design (e.g. accent)
      expect(after[k], `--${k} should change in night`).not.toBe(before[k]);
    }
    // Non-themed tokens (on-accent, yellow, lime, green, lilac) stay put.
    for (const k of COLOURS.filter((c) => !(c in night)))
      expect(after[k], `--${k}`).toBe(before[k]);
    await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  });

  test("noindex meta and exactly one h1", async ({ page }) => {
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator("h1")).toHaveCount(1);
  });
});

test.describe("/dev/tokens visual", () => {
  for (const t of ["day", "night"] as const) {
    test(`swatches ${t}`, async ({ page, meta }) => {
      // Both themes are captured inside each run, so only the day projects at 390 and 1440 take shots.
      const offMatrix = meta.smoke || ![390, 1440].includes(meta.width) || meta.theme !== "day";
      test.skip(offMatrix, "visuals run on chromium-1440-day and chromium-390-day only");
      // One reference renderer for every baseline: Linux (CI). macOS/Windows fonts render differently.
      test.skip(process.platform !== "linux", "visuals run on Linux CI only (one renderer)");
      const baseline = test.info().snapshotPath(`dev-tokens-${t}.png`);
      test.skip(!existsSync(baseline), "Linux baseline not built yet");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/dev/tokens");
      await settle(page);
      await setTheme(page, t);
      await freezeMotion(page);
      await expect(page).toHaveScreenshot(`dev-tokens-${t}.png`, {
        fullPage: true,
        animations: "disabled",
      });
    });
  }
});
