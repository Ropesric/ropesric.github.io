// E3-S01: Home page, hero first. Every expected string is read from home.yaml, never typed here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { test, expect, settle } from "../fixtures";

const site = parse(readFileSync(join(process.cwd(), "src/content/site.yaml"), "utf8"));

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

test("four stops in order, each with h2, eyebrow, body and link", async ({ page }) => {
  const stops = page.getByTestId("home-stop");
  await expect(stops).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    const s = home.stops[i];
    const stop = stops.nth(i);
    await expect(stop.locator("h2")).toHaveText(s.headline);
    await expect(stop.getByText(s.eyebrow, { exact: true })).toBeVisible();
    await expect(stop.getByText(s.body, { exact: true })).toBeVisible();
    await expect(stop.getByRole("link", { name: s.link.label })).toHaveAttribute(
      "href",
      s.link.href,
    );
  }
  await expect(stops.first()).toHaveAttribute("id", "journey");
});

test("each stop has an illustrative label and a decorative scene", async ({ page }) => {
  const stops = page.getByTestId("home-stop");
  for (let i = 0; i < 4; i++) {
    await expect(stops.nth(i).locator(".action-card__sample")).not.toBeEmpty();
    const svg = stops.nth(i).locator(".stop-scene__art svg").first();
    await expect(svg).toHaveAttribute("aria-hidden", "true");
  }
});

test("tab order reaches the four stop links in order", async ({ page }) => {
  const links = page.getByTestId("home-stop").locator("a.home-stop__link");
  await expect(links).toHaveCount(4);
  const hrefs: string[] = [];
  for (let i = 0; i < 4; i++) {
    await links.nth(i).focus();
    await expect(links.nth(i)).toBeFocused();
    hrefs.push((await links.nth(i).getAttribute("href")) ?? "");
  }
  expect(hrefs).toEqual(home.stops.map((s: { link: { href: string } }) => s.link.href));
  await links.nth(0).focus();
  for (let i = 1; i < 4; i++) {
    await page.keyboard.press("Tab");
    await expect(links.nth(i)).toBeFocused();
  }
});

test("closing block shows headline and both lines as an h2", async ({ page }) => {
  const closing = page.locator(".home-closing");
  await expect(closing.locator("h2")).toHaveText(home.closing.headline);
  await expect(closing.getByText(home.closing.line1, { exact: true })).toBeVisible();
  await expect(closing.getByText(home.closing.line2, { exact: true })).toBeVisible();
});

test("the city gate is a real link to /city, art is aria-hidden, hint is its name", async ({
  page,
}) => {
  const gate = page.getByTestId("city-gate");
  await expect(gate).toHaveAttribute("href", "/city");
  await expect(gate).toContainText(home.closing.gateHint);
  await expect(gate.locator("svg")).toHaveAttribute("aria-hidden", "true");
  await expect(page.getByRole("link", { name: home.closing.gateHint })).toHaveCount(1);
});

test("clicking the gate link reaches /city", async ({ page }) => {
  await page.getByTestId("city-gate").click();
  await expect(page).toHaveURL(/\/city\/?$/);
});

test("CTA band shows headline, body and the email button from content", async ({ page }) => {
  const band = page.locator(".home-cta");
  await expect(band.locator("h2")).toHaveText(home.cta.headline);
  await expect(band.getByText(home.cta.body, { exact: true })).toBeVisible();
  const btn = band.getByRole("link", { name: site.ctaLabel });
  await expect(btn).toHaveAttribute("href", `mailto:${site.email}`);
});

test("no form, no price text, one h1", async ({ page }) => {
  await expect(page.locator("form")).toHaveCount(0);
  await expect(page.locator("h1")).toHaveCount(1);
  const text = await page.locator("main").innerText();
  expect(text).not.toMatch(/[$£€]|price/i);
});

test("tab order: gate link comes before the email button, then the footer", async ({ page }) => {
  await page.getByTestId("city-gate").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("cta-email")).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("footer"))).toBe(true);
});
