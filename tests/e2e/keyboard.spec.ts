// Keyboard-only use: skip link, visible focus, no traps, theme toggle works from the keyboard.
import { test, expect, ROUTES } from "./fixtures";

for (const route of ROUTES) {
  test(`keyboard ${route}`, async ({ page, meta }) => {
    test.skip(meta.width < 1024, "keyboard checks run on desktop widths");
    await page.goto(route);
    // Skipped until the shared layout ships a skip link (E1 header work); BaseLayout is a bare placeholder today.
    const skipLinks = page.locator('a[href^="#"]').filter({ hasText: /skip/i });
    test.skip((await skipLinks.count()) === 0, "skip link not built yet");
    await page.keyboard.press("Tab");
    const first = page.locator(":focus");
    await expect(first, "first Tab lands on the skip link").toHaveText(/skip/i);
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          key: el.outerHTML.slice(0, 80),
          outline: s.outlineStyle !== "none" || s.boxShadow !== "none",
          visible: r.width > 0 && r.height > 0,
        };
      });
      if (!info) break;
      expect(info.visible, `focused element is visible: ${info.key}`).toBe(true);
      expect(info.outline, `focus indicator visible: ${info.key}`).toBe(true);
      seen.add(info.key);
    }
    expect(seen.size, "focus moves through the page (no trap)").toBeGreaterThan(2);
  });
}

test("theme toggle works with the keyboard", async ({ page, meta }) => {
  test.skip(meta.width < 1024 || meta.theme === "night", "once per run");
  await page.goto("/");
  const toggle = page.locator("theme-toggle button, [data-theme-toggle]").first();
  test.skip((await toggle.count()) === 0, "theme toggle not built yet (E1-S04)");
  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect
    .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
    .not.toBe(before);
});
