import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { join } from "node:path";

const routes = ["/", "/services", "/how-we-work", "/why", "/city"];

for (const route of routes) {
  test.describe(`route ${route}`, () => {
    test("returns 200 with a title and non-empty h1", async ({ page }) => {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      expect((await page.title()).trim().length).toBeGreaterThan(0);
      const h1 = page.locator("h1").first();
      await expect(h1).toHaveCount(1);
      expect((await h1.innerText()).trim().length).toBeGreaterThan(0);
    });

    test("base layout: lang attr and main landmark", async ({ page }) => {
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("lang", /^[a-z]{2}/i);
      await expect(page.locator("main")).toHaveCount(1);
    });
  });
}

test("build output exists (dist/index.html)", () => {
  expect(existsSync(join(process.cwd(), "dist", "index.html"))).toBe(true);
});
