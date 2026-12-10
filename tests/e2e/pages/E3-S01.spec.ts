// E3-S01: Home page, hero first. Every expected string is read from home.yaml, never typed here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { test, expect, settle, skipTabOnMacWebkit } from "../fixtures";

const site = parse(readFileSync(join(process.cwd(), "src/content/site.yaml"), "utf8"));

const home = parse(readFileSync(join(process.cwd(), "src/content/home.yaml"), "utf8"));

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await settle(page);
});

test("one h1 is the site.yaml heading and the subline sits outside it", async ({ page }) => {
  const h1 = page.locator("h1");
  await expect(h1).toHaveCount(1);
  await expect(h1).toHaveText(site.pages.home.heading);
  await expect(h1).not.toContainText(home.headline.line2);
  await expect(page.getByText(home.headline.line2, { exact: true })).toBeVisible();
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

test("tab order reaches the four stop links in order", async ({ page, browserName }) => {
  skipTabOnMacWebkit(browserName);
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

test("tab order: gate link comes before the email button, then the footer", async ({
  page,
  browserName,
}) => {
  skipTabOnMacWebkit(browserName);
  await page.getByTestId("city-gate").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("cta-email")).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("footer"))).toBe(true);
});

test("chat bubble text sits fully inside its card", async ({ page }) => {
  const chat = page.locator(".action-card--chat, .action-card:has(.action-card__bubble)").first();
  await chat.scrollIntoViewIfNeeded();
  const card = await chat.boundingBox();
  expect(card).not.toBeNull();
  for (const bubble of await chat.locator(".action-card__bubble").all()) {
    const box = await bubble.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(card!.x);
    expect(box!.x + box!.width).toBeLessThanOrEqual(card!.x + card!.width + 0.5);
    const clipped = await bubble.evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(clipped).toBe(false);
    const pad = await bubble.evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft));
    expect(pad).toBeGreaterThan(0);
  }
});

test("reduced motion shows all four stops with their cards visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await settle(page);
  const stops = page.getByTestId("home-stop");
  await expect(stops).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    await expect(stops.nth(i)).toBeVisible();
    await expect(stops.nth(i).locator("h2")).toBeVisible();
    const opacity = await stops
      .nth(i)
      .locator(".action-card")
      .evaluate((el) => getComputedStyle(el).opacity);
    expect(opacity).toBe("1");
  }
});

test("stops are one column below 1024px and content is capped at the board width", async ({
  page,
}, info) => {
  const w = (info.project.metadata as { width: number }).width;
  const stops = page.getByTestId("home-stop");
  const a = await stops.nth(0).locator(".stop-scene__art").boundingBox();
  const t = await stops.nth(0).locator(".stop-scene__text").boundingBox();
  if (w < 1024) expect(t!.y).toBeGreaterThanOrEqual(a!.y + a!.height - 1);
  const wrap = await page.locator(".home-stops").boundingBox();
  expect(wrap!.width).toBeLessThanOrEqual(69 * 16 + 1);
  if (w >= 1920) expect(Math.abs(wrap!.x * 2 + wrap!.width - w)).toBeLessThan(20);
});

test("the page never loads three.js", async ({ page }) => {
  const urls: string[] = [];
  page.on("request", (r) => urls.push(r.url()));
  await page.goto("/");
  await settle(page);
  expect(urls.filter((u) => /three/i.test(u))).toEqual([]);
});

test("stop scenes are aria-hidden and each card carries an illustrative sample label", async ({
  page,
}) => {
  const stops = page.getByTestId("home-stop");
  for (let i = 0; i < 4; i++) {
    const svgs = stops.nth(i).locator(".stop-scene__art svg");
    expect(await svgs.count()).toBeGreaterThan(0);
    for (const svg of await svgs.all()) await expect(svg).toHaveAttribute("aria-hidden", "true");
    await expect(stops.nth(i).locator(".action-card__sample")).toContainText(/sample data/i);
  }
});

test("exactly one inline script (the theme bootstrap), no new inline scripts", async ({ page }) => {
  const res = await page.request.get("/");
  const html = await res.text();
  const inline = html.match(/<script(?![^>]*\ssrc=)[^>]*>/gi) ?? [];
  expect(inline).toHaveLength(1);
});

test("email button address and label come from site.yaml and the page has no other mailto", async ({
  page,
}) => {
  const links = await page
    .locator('a[href^="mailto:"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(links.length).toBeGreaterThan(0);
  for (const l of links) expect(l).toBe(`mailto:${site.email}`);
});
