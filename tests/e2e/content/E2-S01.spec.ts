// E2-S01: rendered pages still show the copy defined in src/content/site.yaml.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { test, expect } from "../fixtures";

type PageCopy = { title: string; heading: string; backLink?: string };
const site = parse(readFileSync(resolve(process.cwd(), "src/content/site.yaml"), "utf8")) as {
  themeToggle: { toNight: string; toDay: string };
  pages: Record<string, PageCopy>;
};

const ROUTES: [string, keyof typeof site.pages][] = [
  ["/", "home"],
  ["/services", "services"],
  ["/how-we-work", "howWeWork"],
  ["/why", "why"],
  ["/city", "city"],
];

for (const [path, key] of ROUTES) {
  test(`${path}: title and h1 match site.yaml`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(site.pages[key].title);
    await expect(page.locator("h1").first()).toHaveText(site.pages[key].heading);
  });
}

test("theme toggle label matches site.yaml and flips with the theme", async ({ page, meta }) => {
  await page.goto("/");
  const btn = page.locator("theme-toggle > button");
  const here = meta.theme === "day" ? site.themeToggle.toNight : site.themeToggle.toDay;
  const there = meta.theme === "day" ? site.themeToggle.toDay : site.themeToggle.toNight;
  await expect(btn).toHaveAttribute("aria-label", here);
  await btn.click();
  await expect(btn).toHaveAttribute("aria-label", there);
});

test("404 page text matches site.yaml", async ({ page }) => {
  await page.goto("/this-page-does-not-exist");
  const c = site.pages.notFound;
  await expect(page).toHaveTitle(c.title);
  await expect(page.locator("h1")).toHaveText(c.heading);
  await expect(page.getByRole("link", { name: c.backLink! })).toHaveAttribute("href", "/");
});
