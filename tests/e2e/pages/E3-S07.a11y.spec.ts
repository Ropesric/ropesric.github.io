// E3-S07: /city banner axe, contrast of stripes and icon, target size, Tab order, hook motion.
import AxeBuilder from "@axe-core/playwright";
import { test, expect, settle, skipTabOnMacWebkit } from "../fixtures";

async function setTheme(page: import("@playwright/test").Page, t: string) {
  await page.evaluate((th) => (document.documentElement.dataset.theme = th), t);
}

test("axe: no serious or critical violations on /city in day and night", async ({ page }) => {
  await page.goto("/city");
  await settle(page);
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

test("stripe band and crane icon keep 3:1 against their adjacent colour, both themes", async ({
  page,
}) => {
  await page.goto("/city");
  await settle(page);
  for (const t of ["day", "night"]) {
    await setTheme(page, t);
    const ratios = await page.evaluate(() => {
      const ctx = document.createElement("canvas").getContext("2d")!;
      const rgb = (c: string): [number, number, number] => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = "#000";
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 1, 1);
        const d = ctx.getImageData(0, 0, 1, 1).data;
        return [d[0], d[1], d[2]];
      };
      const lum = ([r, g, b]: number[]) => {
        const f = (v: number) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const ratio = (a: string, b: string) => {
        const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((m, n) => n - m);
        return (x + 0.05) / (y + 0.05);
      };
      const root = document.querySelector(".construction-banner") as HTMLElement;
      const rs = getComputedStyle(root);
      const yellow = rs.getPropertyValue("--yellow").trim();
      const dark = rs.getPropertyValue("--cb-dark").trim();
      const scene = getComputedStyle(
        document.querySelector(".construction-banner__scene") as Element,
      );
      return { stripe: ratio(yellow, dark), icon: ratio(scene.stroke, yellow) };
    });
    expect(ratios.stripe, `${t} stripe yellow vs dark`).toBeGreaterThanOrEqual(3);
    expect(ratios.icon, `${t} crane stroke vs yellow fill`).toBeGreaterThanOrEqual(3);
  }
});

test("both links are at least 44px tall and wide", async ({ page }) => {
  await page.goto("/city");
  await settle(page);
  for (const id of ["city-email", "city-services"]) {
    const box = await page.getByTestId(id).boundingBox();
    expect(box?.height ?? 0, `${id} height`).toBeGreaterThanOrEqual(44);
    expect(box?.width ?? 0, `${id} width`).toBeGreaterThanOrEqual(44);
  }
});

test("keyboard: email button then services link, each with a visible focus ring", async ({
  page,
  browserName,
}) => {
  skipTabOnMacWebkit(browserName);
  await page.goto("/city");
  await settle(page);
  const order: string[] = [];
  for (let i = 0; i < 40 && order.length < 2; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const visible =
        (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
      return { id: el.dataset.testid ?? "", visible };
    });
    if (info && (info.id === "city-email" || info.id === "city-services")) {
      expect(info.visible, `focus ring on ${info.id}`).toBe(true);
      order.push(info.id);
    }
  }
  expect(order).toEqual(["city-email", "city-services"]);
});

const hookAnims = (page: import("@playwright/test").Page) =>
  page.evaluate(() =>
    (document.querySelector(".cb-hook") as Element)
      .getAnimations()
      .map((a) => ({ state: a.playState, name: (a as CSSAnimation).animationName })),
  );

test("reduced motion: the hook has no animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/city");
  await settle(page);
  expect(await hookAnims(page)).toEqual([]);
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running").length,
  );
  expect(running).toBe(0);
});

test("normal motion: hook sways within 3 s and pauses when scrolled off-screen", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/city");
  await settle(page);
  await expect.poll(async () => (await hookAnims(page)).map((a) => a.state)).toEqual(["running"]);
  const cycle = await page.evaluate(() => {
    const a = (document.querySelector(".cb-hook") as Element).getAnimations()[0];
    const t = a.effect!.getComputedTiming();
    return (
      (t.duration as number) * (a.effect!.getTiming().direction?.includes("alternate") ? 2 : 1)
    );
  });
  expect(cycle).toBeLessThanOrEqual(3000);
  // Test-only tall spacer so the banner can leave the viewport on short pages.
  await page.evaluate(() => {
    const s = document.createElement("div");
    s.style.height = "5000px";
    document.body.appendChild(s);
  });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(async () => (await hookAnims(page)).map((a) => a.state)).toEqual(["paused"]);
});
