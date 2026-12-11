// E4-S03: scroll reveals and idle loops on the Home stops. Copy is read from home.yaml, never typed here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { parse } from "yaml";
import { test, expect, settle } from "../fixtures";

const home = parse(readFileSync(join(process.cwd(), "src/content/home.yaml"), "utf8"));
const headlines: string[] = home.stops.map((s: { headline: string }) => s.headline);

const STOP = '[data-testid="home-stop"]';

const reducedMotion = (page: Page) =>
  page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);

/** Scroll the whole page in steps so every reveal and observer fires. */
async function scrollThrough(page: Page) {
  const step = await page.evaluate(() => Math.round(innerHeight * 0.6));
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let y = 0; y <= max + step; y += step) {
    await page.evaluate((v) => scrollTo(0, v), Math.min(y, max));
    await page.waitForTimeout(60);
  }
}

test("there are four stops and each has art and text parts", async ({ page }) => {
  await page.goto("/");
  await settle(page);
  await expect(page.locator(STOP)).toHaveCount(4);
  await expect(page.locator(`${STOP} .stop-scene__art`)).toHaveCount(4);
  await expect(page.locator(`${STOP} .stop-scene__text`)).toHaveCount(4);
});

test("reveal classes sit on the art and text of every stop, never on the hero", async ({
  page,
}) => {
  await page.goto("/");
  await settle(page);
  await expect(page.locator(`${STOP} .stop-scene__art.reveal--art`)).toHaveCount(4);
  await expect(page.locator(`${STOP} .stop-scene__text.reveal--text`)).toHaveCount(4);
  await expect(page.locator("main > :first-child .reveal--art, .hero .reveal--text")).toHaveCount(
    0,
  );
});

test("reduced motion: all stop text is visible, opacity 1, no transform", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await settle(page);
  const stops = page.locator(STOP);
  for (let i = 0; i < 4; i++) {
    const stop = stops.nth(i);
    await stop.scrollIntoViewIfNeeded();
    await expect(stop.getByRole("heading", { level: 2 })).toHaveText(headlines[i]!);
    await expect(stop.getByRole("heading", { level: 2 })).toBeVisible();
    const state = await stop.evaluate((el) => {
      const eff = (e: Element) => {
        let o = 1;
        for (let n: Element | null = e; n; n = n.parentElement)
          o *= parseFloat(getComputedStyle(n).opacity);
        return o;
      };
      const parts = [...el.querySelectorAll(".stop-scene__art, .stop-scene__text")];
      return parts.map((p) => ({ o: eff(p), t: getComputedStyle(p).transform }));
    });
    for (const s of state) {
      expect(s.o).toBe(1);
      expect(s.t === "none" || s.t === "matrix(1, 0, 0, 1, 0, 0)").toBe(true);
    }
  }
});

test("JavaScript off: every stop heading and body is in the page and visible", async ({
  browser,
  baseURL,
  meta,
}) => {
  const ctx = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
    viewport: { width: meta.width, height: 900 },
  });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.locator(STOP)).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    const stop = page.locator(STOP).nth(i);
    await expect(stop.getByRole("heading", { level: 2 })).toHaveText(headlines[i]!);
    await expect(stop.getByRole("heading", { level: 2 })).toBeVisible();
    await expect(stop.locator(".stop-scene__body")).toBeVisible();
    const o = await stop.locator(".stop-scene__text").evaluate((e) => getComputedStyle(e).opacity);
    expect(o).toBe("1");
  }
  await ctx.close();
});

test("smoke (all engines): every stop text can be read after scrolling through", async ({
  page,
}) => {
  await page.goto("/");
  await settle(page);
  await scrollThrough(page);
  for (let i = 0; i < 4; i++) {
    const stop = page.locator(STOP).nth(i);
    await stop.scrollIntoViewIfNeeded();
    await expect(stop.getByRole("heading", { level: 2 })).toHaveText(headlines[i]!);
    await expect(stop.locator(".stop-scene__body")).toBeVisible();
    await expect(stop.locator(".home-stop__link")).toBeVisible();
  }
});

test("layout shift total stays under 0.01 over a full-page scroll", async ({
  page,
  browserName,
  meta,
}) => {
  test.skip(
    browserName !== "chromium",
    "layout-shift entries exist in Chromium only; runs on Chromium",
  );
  test.skip(![390, 1440].includes(meta.width), "CLS is measured at 390 and 1440 only");
  await page.addInitScript(() => {
    const w = window as unknown as { __cls: number };
    w.__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[])
        if (!e.hadRecentInput) w.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/");
  await settle(page);
  await scrollThrough(page);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(200);
  const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
  expect(cls).toBeLessThan(0.01);
});

test("every [data-loop] is paused off-screen and running on-screen", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "in-view loop check runs on Chromium only");
  test.skip(await reducedMotion(page), "loops run on no-preference projects only");
  await page.goto("/");
  await settle(page);
  expect(await page.locator(`${STOP} .stop-scene__svg [data-loop]`).count()).toBe(4);
  const read = () =>
    page.evaluate((sel) => {
      const out: { onScreen: boolean; state: string }[] = [];
      for (const stop of document.querySelectorAll(sel)) {
        const r = stop.getBoundingClientRect();
        const onScreen = r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.2;
        const offScreen = r.bottom < 0 || r.top > innerHeight;
        if (!onScreen && !offScreen) continue; // ambiguous band: skip
        for (const el of stop.querySelectorAll("[data-loop]"))
          out.push({ onScreen, state: getComputedStyle(el).animationPlayState });
      }
      return out;
    }, STOP);
  let sawOn = false;
  let sawOff = false;
  for (let i = 0; i < 4; i++) {
    await page.locator(STOP).nth(i).scrollIntoViewIfNeeded();
    await page
      .locator(STOP)
      .nth(i)
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(250);
    for (const s of await read()) {
      if (s.onScreen) {
        sawOn = true;
        expect(s.state, "loop on-screen").toBe("running");
      } else {
        sawOff = true;
        expect(s.state, "loop off-screen").toBe("paused");
      }
    }
  }
  expect(sawOn && sawOff).toBe(true);
});

test("data-in-view is set on a stop when on-screen and absent when off-screen", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "in-view toggle check runs on Chromium only");
  await page.goto("/");
  await settle(page);
  const scenes = page.locator(`${STOP}.stop-scene, ${STOP} .stop-scene, .stop-scene`);
  const count = await scenes.count();
  expect(count).toBeGreaterThanOrEqual(4);
  let sawOn = false;
  let sawOff = false;
  for (let i = 0; i < 4; i++) {
    await page
      .locator(STOP)
      .nth(i)
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(300);
    const states = await page.evaluate(() =>
      [...document.querySelectorAll(".stop-scene")].map((el) => {
        const r = el.getBoundingClientRect();
        return {
          on: r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4,
          off: r.bottom < 0 || r.top > innerHeight,
          flag: el.hasAttribute("data-in-view"),
        };
      }),
    );
    for (const s of states) {
      if (s.on) {
        sawOn = true;
        expect(s.flag, "on-screen has data-in-view").toBe(true);
      } else if (s.off) {
        sawOff = true;
        expect(s.flag, "off-screen lacks data-in-view").toBe(false);
      }
    }
  }
  expect(sawOn && sawOff).toBe(true);
});

test("reduced motion: loops are not running", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await settle(page);
  expect(await page.locator(`${STOP} .stop-scene__svg [data-loop]`).count()).toBe(4);
  await scrollThrough(page);
  const running = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a.playState === "running" && a.effect instanceof KeyframeEffect)
      .filter((a) => (a.effect as KeyframeEffect).target?.closest("[data-loop]"))
      .map((a) => (a as CSSAnimation).animationName),
  );
  expect(running).toEqual([]);
});

test("no horizontal scroll at 390, 834, 1440 and 1920 while scrolled through all stops", async ({
  page,
}) => {
  await page.goto("/");
  await settle(page);
  for (const width of [390, 834, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(250);
    const step = 540;
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; y <= max + step; y += step) {
      await page.evaluate((v) => scrollTo(0, v), Math.min(y, max));
      await page.waitForTimeout(40);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `width ${width} at y ${y}`).toBeLessThanOrEqual(0);
    }
  }
});

test("revealing does not move the stops the car is measured from", async ({ page }) => {
  await page.goto("/");
  await settle(page);
  const rects = () =>
    page.evaluate(
      (sel) =>
        [...document.querySelectorAll(sel)].map((e) => {
          const r = e.getBoundingClientRect();
          return { top: Math.round(r.top + scrollY), height: Math.round(r.height) };
        }),
      STOP,
    );
  await page.evaluate(() => scrollTo(0, 0));
  const before = await rects();
  await scrollThrough(page);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(200);
  const after = await rects();
  expect(before).toHaveLength(4);
  for (let i = 0; i < 4; i++) {
    expect(Math.abs(after[i]!.top - before[i]!.top), `stop ${i} top`).toBeLessThanOrEqual(1);
    expect(Math.abs(after[i]!.height - before[i]!.height), `stop ${i} height`).toBeLessThanOrEqual(
      1,
    );
  }
});

test("revealing does not add a second inline script or a three.js request", async ({ page }) => {
  const urls: string[] = [];
  page.on("request", (r) => urls.push(r.url()));
  await page.goto("/");
  await settle(page);
  await scrollThrough(page);
  expect(urls.filter((u) => /three/i.test(u))).toHaveLength(0);
  expect(await page.locator("script:not([src])").count()).toBe(1);
});
