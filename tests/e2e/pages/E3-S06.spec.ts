// E3-S06: the 404 page. Expected strings come from site.yaml, never typed here.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { test, expect, settle } from "../fixtures";

const site = parse(readFileSync(join(process.cwd(), "src/content/site.yaml"), "utf8"));

test("dist/404.html is built", () => {
  expect(existsSync(join(process.cwd(), "dist", "404.html"))).toBe(true);
});

test.describe("404 page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/404");
    await settle(page);
  });

  test("one h1 from site.yaml, noindex, no form", async ({ page }) => {
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(site.pages.notFound.heading);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator("form")).toHaveCount(0);
  });

  test("home link goes to / and email link is the site mailto", async ({ page }) => {
    const home = page.getByTestId("not-found-home");
    await expect(home).toHaveText(site.pages.notFound.backLink);
    await expect(home).toHaveAttribute("href", "/");
    await expect(page.getByTestId("not-found-email")).toHaveAttribute(
      "href",
      `mailto:${site.email}`,
    );
  });

  test("home link is keyboard reachable with a visible focus ring", async ({ page }) => {
    const home = page.getByTestId("not-found-home");
    await home.focus();
    await expect(home).toBeFocused();
    const outline = await home.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe("none");
  });

  test("no horizontal scroll", async ({ page }) => {
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over).toBeLessThanOrEqual(0);
  });
});

test("an unknown URL with a long path lands on the 404 page", async ({ page }) => {
  const res = await page.goto(`/${"long-path-".repeat(20)}`);
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText(site.pages.notFound.heading);
  await expect(page.getByTestId("not-found-home")).toHaveAttribute("href", "/");
});
