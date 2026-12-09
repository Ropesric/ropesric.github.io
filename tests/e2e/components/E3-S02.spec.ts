// E3-S02: StopScene + ActionCard on /dev/scenes, day + night, every width.
import AxeBuilder from "@axe-core/playwright";
import { test, expect, settle } from "../fixtures";
import type { Page } from "@playwright/test";

const ROUTE = "/dev/scenes";
const NAMES = ["enquiries", "order", "chat", "handbook"] as const;
const id = (page: Page, t: string) => page.locator(`[data-testid="${t}"]`);

test.beforeEach(async ({ page, meta }) => {
  await page.goto(ROUTE);
  await settle(page);
  await page.evaluate((t) => (document.documentElement.dataset.theme = t), meta.theme);
});

test("page basics: noindex and sample label", async ({ page }) => {
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(id(page, "sample-label")).toBeVisible();
});

for (const n of NAMES) {
  test(`scene ${n}: svg aria-hidden, stop title and body visible as text alternative`, async ({
    page,
  }) => {
    const scene = id(page, `scene-${n}`);
    const svg = scene.locator("svg").first();
    await expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(await scene.locator("svg:not([aria-hidden='true'])").count()).toBe(0);
    await expect(scene.locator(".stop-scene__title")).toBeVisible();
    await expect(scene.locator(".stop-scene__title")).not.toBeEmpty();
    await expect(scene.locator(".stop-scene__body")).toBeVisible();
    await expect(scene.locator(".stop-scene__body")).not.toBeEmpty();
  });

  test(`card ${n}: no focusable elements inside`, async ({ page }) => {
    const n_ = await id(page, `card-${n}`).evaluate(
      (el) =>
        el.querySelectorAll(
          "a[href],button,input,select,textarea,[tabindex]:not([tabindex='-1']),[contenteditable]",
        ).length,
    );
    expect(n_).toBe(0);
  });

  test(`card ${n}: all text >= 13px`, async ({ page }) => {
    const small = await id(page, `card-${n}`).evaluate((el) => {
      const out: string[] = [];
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) {
        if (!t.textContent?.trim()) continue;
        const p = t.parentElement!;
        const fs = parseFloat(getComputedStyle(p).fontSize);
        if (fs < 13) out.push(`${p.className}:${fs}`);
      }
      return out;
    });
    expect(small).toEqual([]);
  });
}

test("Tab order skips the cards", async ({ page }) => {
  const seen: boolean[] = [];
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Tab");
    seen.push(await page.evaluate(() => !!document.activeElement?.closest(".cg-card")));
  }
  expect(seen).not.toContain(true);
});

test("phone: card is full width of its container", async ({ page, meta }) => {
  test.skip(meta.width !== 390, "phone layout checks run on 390 only");
  for (const n of NAMES) {
    const r = await id(page, `card-${n}`).evaluate((wrap) => {
      const c = wrap.querySelector(".action-card") as HTMLElement;
      return { w: c.getBoundingClientRect().width, p: wrap.getBoundingClientRect().width };
    });
    expect(Math.abs(r.w - r.p)).toBeLessThanOrEqual(1);
  }
});

test("animation pauses off-screen and runs in view", async ({ page }) => {
  const reduced = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  test.skip(reduced, "animation checks run on motion-allowed projects only");
  const card = id(page, "card-handbook");
  const state = () =>
    card.evaluate((el) => {
      const els = [...el.querySelectorAll<HTMLElement>("*")].filter(
        (e) => getComputedStyle(e).animationName !== "none",
      );
      return {
        count: els.length,
        states: [...new Set(els.map((e) => getComputedStyle(e).animationPlayState))],
      };
    });
  await card.scrollIntoViewIfNeeded();
  await expect.poll(async () => (await state()).states).toEqual(["running"]);
  expect((await state()).count).toBeGreaterThan(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(async () => (await state()).states).toEqual(["paused"]);
});

test("axe: 0 violations on main", async ({ page }) => {
  const r = await new AxeBuilder({ page }).include("main").analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
});
