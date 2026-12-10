// E3-S06: 404 page axe in both themes, keyboard reach with visible focus, reduced motion.
import AxeBuilder from "@axe-core/playwright";
import { test, expect, settle, skipTabOnMacWebkit } from "../fixtures";

test("axe: no serious or critical violations on /404 in day and night", async ({ page }) => {
  await page.goto("/404");
  await settle(page);
  for (const t of ["day", "night"]) {
    await page.evaluate((th) => (document.documentElement.dataset.theme = th), t);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const bad = violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${t}: ${v.id} (${v.impact}): ${v.nodes.length} node(s)`);
    expect(bad).toEqual([]);
  }
});

test("keyboard: home link and email link are reached with a visible focus ring", async ({
  page,
  browserName,
}) => {
  skipTabOnMacWebkit(browserName);
  await page.goto("/404");
  await settle(page);
  const seen = new Set<string>();
  for (let i = 0; i < 30 && seen.size < 2; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const visible =
        (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
      return { id: el.dataset.testid ?? "", visible };
    });
    if (info && (info.id === "not-found-home" || info.id === "not-found-email")) {
      expect(info.visible, `focus ring on ${info.id}`).toBe(true);
      seen.add(info.id);
    }
  }
  expect([...seen].sort()).toEqual(["not-found-email", "not-found-home"]);
});

test("reduced motion: the card is visible and nothing animates", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/404");
  await settle(page);
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByTestId("not-found-home")).toBeVisible();
  const op = await page.locator("h1").evaluate((el) => getComputedStyle(el).opacity);
  expect(op).toBe("1");
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running").length,
  );
  expect(running).toBe(0);
});
