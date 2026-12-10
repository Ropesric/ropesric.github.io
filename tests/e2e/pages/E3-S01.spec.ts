// E3-S01: Home page, hero first. Every expected string is read from home.yaml, never typed here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { test, expect, settle } from "../fixtures";

const home = parse(readFileSync(join(process.cwd(), "src/content/home.yaml"), "utf8"));

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await settle(page);
});

test("one h1 holds both headline lines", async ({ page }) => {
  const h1 = page.locator("h1");
  await expect(h1).toHaveCount(1);
  await expect(h1).toContainText(home.headline.line1.replace(/\s+\S+$/, ""));
  await expect(h1).toContainText(home.headline.line2);
});

test("hero text comes from home.yaml", async ({ page }) => {
  await expect(page.getByText(home.eyebrow, { exact: true })).toBeVisible();
  await expect(page.getByText(home.lede, { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: home.scrollHint })).toBeVisible();
});

test("the arrow under the headline is aria-hidden inline SVG", async ({ page }) => {
  const svgs = page.locator("h1 svg");
  expect(await svgs.count()).toBeGreaterThan(0);
  for (const svg of await svgs.all()) await expect(svg).toHaveAttribute("aria-hidden", "true");
});

test("the scroll hint targets #journey, which exists", async ({ page }) => {
  const hint = page.getByRole("link", { name: home.scrollHint });
  await expect(hint).toHaveAttribute("href", "#journey");
  await expect(page.locator("#journey")).toHaveCount(1);
});

test("ride pass shows label, count, meta and the scroll-start line", async ({ page }) => {
  await expect(page.getByText(home.ridePass.label, { exact: true })).toBeVisible();
  await expect(page.getByText(home.ridePass.count, { exact: true })).toBeVisible();
  await expect(page.getByText(home.ridePass.meta, { exact: true })).toBeVisible();
  await expect(page.getByText(home.scrollStart, { exact: true })).toBeVisible();
});

test("no horizontal scroll", async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
