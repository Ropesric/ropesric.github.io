// E4-S02: axe on Home with the road, aria-hidden art, reduced motion in both themes.
import AxeBuilder from "@axe-core/playwright";
import { test, expect, settle } from "../fixtures";

async function setTheme(page: import("@playwright/test").Page, t: string) {
  await page.evaluate((th) => (document.documentElement.dataset.theme = th), t);
}

test("axe: no serious or critical violations on / with the road, day and night", async ({
  page,
}) => {
  await page.goto("/");
  await settle(page);
  await expect(page.locator(".drive-road__lane")).toHaveCount(1);
  for (const t of ["day", "night"]) {
    await setTheme(page, t);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const bad = violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${t}: ${v.id} (${v.impact}): ${v.nodes.length} node(s)`);
    expect(bad).toEqual([]);
  }
});

test("road and car art is aria-hidden and has no focus stop", async ({ page }) => {
  await page.goto("/");
  await settle(page);
  const info = await page.evaluate(() => {
    const lane = document.querySelector(".drive-road__lane") as HTMLElement;
    const focusable = lane.querySelectorAll(
      "a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])",
    ).length;
    const svgs = [...document.querySelectorAll(".drive-road svg")];
    return {
      laneHidden: lane.getAttribute("aria-hidden"),
      focusable,
      svgCount: svgs.length,
      svgsExposed: svgs.filter((s) => !s.closest("[aria-hidden='true']")).length,
      svgsFocusable: svgs.filter((s) => s.getAttribute("focusable") !== "false").length,
    };
  });
  expect(info.laneHidden).toBe("true");
  expect(info.focusable).toBe(0);
  expect(info.svgCount).toBeGreaterThan(0);
  expect(info.svgsExposed).toBe(0);
  expect(info.svgsFocusable).toBe(0);
});

for (const scheme of ["light", "dark"] as const) {
  test(`reduced motion (${scheme}): nothing animates, car parked at STOP, no gsap`, async ({
    page,
  }) => {
    const gsap: string[] = [];
    page.on("request", (r) => {
      if (/gsap|ScrollTrigger/i.test(r.url())) gsap.push(r.url());
    });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: scheme });
    await page.goto("/");
    await settle(page);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(200);
    const running = await page.evaluate(() =>
      [...document.querySelectorAll("[data-drive-car], [data-drive-car-side], drive-car")]
        .flatMap((e) => e.getAnimations({ subtree: true }))
        .filter((a) => a.playState === "running")
        .map((a) => (a as CSSAnimation).animationName),
    );
    expect(running).toEqual([]);
    expect(gsap).toHaveLength(0);
    const side = page.locator("[data-drive-car-side]");
    await expect(side).toBeVisible();
    const box = await page.evaluate(() => {
      const r = document.querySelector("[data-drive-car-side]")!.getBoundingClientRect();
      const s = document.querySelector(".dr-sign-text")!.getBoundingClientRect();
      return { left: r.left, right: r.right, signLeft: s.left };
    });
    expect(box.left).toBeGreaterThanOrEqual(-1);
    expect(box.right).toBeLessThanOrEqual(box.signLeft + 1);
  });
}
