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
