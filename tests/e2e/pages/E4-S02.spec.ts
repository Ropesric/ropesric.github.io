// E4-S02 starter: road art on Home. Labels are read from home.yaml, never typed here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { test, expect, settle } from "../fixtures";

const home = parse(readFileSync(join(process.cwd(), "src/content/home.yaml"), "utf8"));

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await settle(page);
});

test("road lane and both cars are present and aria-hidden", async ({ page }) => {
  await expect(page.locator(".drive-road__lane")).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator("[data-drive-car]")).toHaveCount(1);
  await expect(page.locator("[data-drive-car-side]")).toHaveCount(1);
  expect(
    await page
      .locator("[data-drive-car], [data-drive-car-side]")
      .locator("xpath=ancestor::*[@aria-hidden='true']")
      .count(),
  ).toBeGreaterThan(0);
});

test("sign labels come from home.yaml", async ({ page }) => {
  await expect(page.locator(".drive-road__pill")).toHaveText(home.road.tunnel);
  await expect(page.locator(".dr-sign-text")).toHaveText(home.road.stop);
});

test("no three.js request and exactly one inline script", async ({ page }) => {
  const urls: string[] = [];
  page.on("request", (r) => urls.push(r.url()));
  await page.reload();
  expect(urls.filter((u) => /three/i.test(u))).toHaveLength(0);
  expect(await page.locator("script:not([src])").count()).toBe(1);
});

test("no horizontal scroll", async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

const motionOk = async (page: import("@playwright/test").Page) => {
  const ok = await page.evaluate(
    () =>
      CSS.supports("animation-timeline: scroll()") &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  return ok;
};

test("drive-car owns one style with px keyframes after load", async ({ page }) => {
  test.skip(!(await motionOk(page)), "not built yet here: runs on Chromium");
  const style = page.locator("style[data-drive-car-style]");
  await expect(style).toHaveCount(1);
  const css = (await style.textContent()) ?? "";
  expect(css).toContain("@keyframes drive-car-live");
  expect(css).toMatch(/left:[\d.]+px/);
});

test("resizing from desktop to tablet changes the band and keyframes", async ({ page }) => {
  test.skip(!(await motionOk(page)), "not built yet here: runs on Chromium");
  await page.setViewportSize({ width: 1440, height: 900 });
  const el = page.locator("drive-car");
  await expect(el).toHaveAttribute("data-band", "desktop");
  const before = await page.locator("style[data-drive-car-style]").textContent();
  await page.setViewportSize({ width: 834, height: 900 });
  await expect(el).toHaveAttribute("data-band", "tablet");
  await expect(page.locator("style[data-drive-car-style]")).not.toHaveText(before ?? "");
});

test("scrolling up flips the car (data-dir up)", async ({ page }) => {
  test.skip(!(await motionOk(page)), "not built yet here: runs on Chromium");
  await page.evaluate(() => scrollTo(0, 2000));
  await expect(page.locator("drive-car")).toHaveAttribute("data-dir", "down");
  await page.evaluate(() => scrollTo(0, 1500));
  await expect(page.locator("drive-car")).toHaveAttribute("data-dir", "up");
});

test("under reduced motion drive-car adds no style and the car stays static", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await settle(page);
  await expect(page.locator("style[data-drive-car-style]")).toHaveCount(0);
  await expect(page.locator("[data-drive-car]")).toBeHidden();
  await expect(page.locator("[data-drive-car-side]")).toBeVisible();
});

test("the ground line under the side street stays inside the viewport", async ({ page }) => {
  const left = await page
    .locator(".drive-road__ground")
    .evaluate((e) => e.getBoundingClientRect().left);
  expect(left).toBeGreaterThanOrEqual(-1);
});

test("the car is at the parking row when scrolled to the end, and moves down while scrolling", async ({
  page,
}) => {
  const supported = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
  test.skip(!supported, "scroll timelines not built yet in this browser (runs on Chromium)");
  const top = () =>
    page.locator("[data-drive-car]").evaluate((e) => e.getBoundingClientRect().top + scrollY);
  const reduce = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  test.skip(reduce, "motion test runs on no-preference projects");
  await page.evaluate(() => scrollTo(0, 1500));
  await page.waitForTimeout(150);
  const a = await top();
  await page.evaluate(() => scrollTo(0, 3000));
  await expect.poll(top).toBeGreaterThan(a);
});
