// E1-S04: theme boot + <theme-toggle>. Uses plain Playwright (not ./fixtures): the shared fixture forces
// data-theme on every load, which would hide exactly what these tests check (boot, storage, OS preference).
import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Browser, type Page } from "@playwright/test";

const ROUTE = "/";
const html = (page: Page) => page.locator("html");

async function fresh(browser: Browser, colorScheme: "light" | "dark", javaScriptEnabled = true) {
  // Keep the project's viewport so each width in the matrix is really tested.
  const viewport = test.info().project.use.viewport ?? null;
  const context = await browser.newContext({ colorScheme, javaScriptEnabled, viewport });
  return { context, page: await context.newPage() };
}

test.describe("theme toggle control", () => {
  test("real button in <theme-toggle>, pressed state, name, 44px target", async ({ browser }) => {
    const { context, page } = await fresh(browser, "light");
    await page.goto(ROUTE);
    const btn = page.locator("theme-toggle > button");
    await expect(btn).toHaveCount(1);
    expect(await btn.evaluate((e) => e.tagName)).toBe("BUTTON");
    await expect(btn).toHaveAttribute("aria-pressed", /^(true|false)$/);
    expect(((await btn.getAttribute("aria-label")) ?? "").trim().length).toBeGreaterThan(0);
    const box = await btn.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await context.close();
  });

  test("click flips theme, aria-pressed and storage; survives reload", async ({ browser }) => {
    const { context, page } = await fresh(browser, "light");
    await page.goto(ROUTE);
    const btn = page.locator("theme-toggle > button");
    await expect(html(page)).toHaveAttribute("data-theme", "day");
    await expect(btn).toHaveAttribute("aria-pressed", "false");
    await btn.click();
    await expect(html(page)).toHaveAttribute("data-theme", "night");
    await expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("night");

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-theme", "night");
    await expect(btn).toHaveAttribute("aria-pressed", "true");

    await btn.click();
    await expect(html(page)).toHaveAttribute("data-theme", "day");
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("day");
    await context.close();
  });

  test("data-theme is already set at DOMContentLoaded (no flash)", async ({ browser }) => {
    const { context, page } = await fresh(browser, "light");
    await page.goto(ROUTE);
    await page.evaluate(() => localStorage.setItem("theme", "night"));
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        (window as unknown as { __atDcl: string | undefined }).__atDcl =
          document.documentElement.dataset.theme;
      });
    });
    await page.reload();
    expect(await page.evaluate(() => (window as unknown as { __atDcl?: string }).__atDcl)).toBe(
      "night",
    );
    await context.close();
  });
});

test.describe("OS preference", () => {
  test("dark OS and empty storage starts in night", async ({ browser }) => {
    const { context, page } = await fresh(browser, "dark");
    await page.goto(ROUTE);
    await expect(html(page)).toHaveAttribute("data-theme", "night");
    await expect(page.locator("theme-toggle > button")).toHaveAttribute("aria-pressed", "true");
    await context.close();
  });

  test("light OS and empty storage starts in day", async ({ browser }) => {
    const { context, page } = await fresh(browser, "light");
    await page.goto(ROUTE);
    await expect(html(page)).toHaveAttribute("data-theme", "day");
    await context.close();
  });

  test("OS change is followed until the user chooses", async ({ browser }) => {
    const { context, page } = await fresh(browser, "light");
    await page.goto(ROUTE);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(html(page)).toHaveAttribute("data-theme", "night");
    await context.close();
  });

  test("after a user choice, OS changes do not override it", async ({ browser }) => {
    const { context, page } = await fresh(browser, "light");
    await page.goto(ROUTE);
    await page.locator("theme-toggle > button").click(); // day -> night, saved
    await expect(html(page)).toHaveAttribute("data-theme", "night");
    await page.emulateMedia({ colorScheme: "light" });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.emulateMedia({ colorScheme: "light" });
    await expect(html(page)).toHaveAttribute("data-theme", "night");
    await page.reload();
    await expect(html(page)).toHaveAttribute("data-theme", "night");
    await context.close();
  });
});

test.describe("JavaScript disabled", () => {
  test("no data-theme, OS-dark fallback tokens apply, page readable", async ({ browser }) => {
    const { context, page } = await fresh(browser, "dark", false);
    await page.goto(ROUTE);
    expect(await html(page).getAttribute("data-theme")).toBeNull();
    const ink = await page.evaluate(() => {
      const p = document.createElement("div");
      document.body.appendChild(p);
      p.style.color = "var(--ink)";
      return getComputedStyle(p).color;
    });
    expect(ink).toBe("rgb(243, 241, 250)"); // --ink night #f3f1fa
    await expect(page.locator("h1").first()).toBeVisible();
    await context.close();
  });
});

test.describe("axe on the toggle", () => {
  for (const scheme of ["light", "dark"] as const) {
    test(`no violations, ${scheme === "light" ? "day" : "night"}`, async ({ browser }) => {
      const { context, page } = await fresh(browser, scheme);
      await page.goto(ROUTE);
      await expect(html(page)).toHaveAttribute("data-theme", scheme === "light" ? "day" : "night");
      const { violations } = await new AxeBuilder({ page })
        .include("theme-toggle")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
      await context.close();
    });
  }
});
