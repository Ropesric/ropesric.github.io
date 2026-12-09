// E1-S02 AC1: one token change re-skins the Tailwind button; computed styles, no pixel baselines.
import { test, expect, settle } from "../fixtures";
import type { Page } from "@playwright/test";

// Resolve a CSS colour expression to its computed colour via a probe element.
const resolveColour = (page: Page, expr: string) =>
  page.evaluate((e) => {
    const p = document.createElement("div");
    p.style.background = e;
    document.body.appendChild(p);
    const c = getComputedStyle(p).backgroundColor;
    p.remove();
    return c;
  }, expr);
const buttonBg = (page: Page) =>
  page.getByTestId("sample-button").evaluate((el) => getComputedStyle(el).backgroundColor);

test.describe("/dev/tokens sample button follows --accent", () => {
  test.beforeEach(async ({ page, meta }) => {
    test.skip(meta.smoke, "tests run on chromium projects only");
    await page.goto("/dev/tokens");
    await settle(page);
  });

  test("background equals the computed --accent", async ({ page }) => {
    const accent = await resolveColour(page, "var(--accent)");
    expect(accent).not.toBe("rgba(0, 0, 0, 0)");
    expect(await buttonBg(page)).toBe(accent);
  });

  test("changing --accent on :root re-skins the button", async ({ page }) => {
    const green = await resolveColour(page, "var(--green)");
    const before = await buttonBg(page);
    expect(green).not.toBe(before);
    await page.evaluate(() => {
      const root = document.documentElement;
      const g = getComputedStyle(root).getPropertyValue("--green").trim();
      root.style.setProperty("--accent", g);
    });
    expect(await buttonBg(page)).toBe(green);
  });

  test("with data-theme=night the button still uses --accent", async ({ page }) => {
    await page.evaluate(() => document.documentElement.setAttribute("data-theme", "night"));
    const accent = await resolveColour(page, "var(--accent)");
    expect(await buttonBg(page)).toBe(accent);
    await page.evaluate(() =>
      document.documentElement.style.setProperty("--accent", "var(--lilac)"),
    );
    expect(await buttonBg(page)).toBe(await resolveColour(page, "var(--lilac)"));
  });
});
