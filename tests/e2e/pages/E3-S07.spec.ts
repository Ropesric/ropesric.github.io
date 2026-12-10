// E3-S07: /city under-construction banner. Expected strings come from site.yaml, never typed here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { test, expect, settle } from "../fixtures";

const site = parse(readFileSync(join(process.cwd(), "src/content/site.yaml"), "utf8"));
const city = site.pages.city;

test.describe("city banner", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/city");
    await settle(page);
  });

  test("one h1 equals the yaml heading", async ({ page }) => {
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(city.heading);
  });

  test("eyebrow, body and note come from site.yaml", async ({ page }) => {
    await expect(page.getByTestId("city-eyebrow")).toHaveText(city.eyebrow);
    await expect(page.getByTestId("city-body")).toHaveText(city.body);
    await expect(page.getByTestId("city-note")).toHaveText(city.note);
  });

  test("email CTA is the site mailto and the services link goes to /services", async ({ page }) => {
    const email = page.getByTestId("city-email");
    await expect(email).toHaveText(site.ctaLabel);
    await expect(email).toHaveAttribute("href", `mailto:${site.email}`);
    const services = page.getByTestId("city-services");
    await expect(services).toHaveText(city.servicesLabel);
    await expect(services).toHaveAttribute("href", "/services");
  });

  test("no canvas and no city marker on the page", async ({ page }) => {
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator("[data-city]")).toHaveCount(0);
  });

  test("exactly one inline script (the theme bootstrap)", async ({ page }) => {
    const res = await page.request.get("/city");
    const html = await res.text();
    const inline = html.match(/<script(?![^>]*\ssrc=)[^>]*>/gi) ?? [];
    expect(inline).toHaveLength(1);
  });

  test("no horizontal scroll", async ({ page }) => {
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over).toBeLessThanOrEqual(0);
  });
});

test("no three.js or city chunk is requested on /city", async ({ page }) => {
  const urls: string[] = [];
  page.on("request", (r) => urls.push(new URL(r.url()).pathname));
  await page.goto("/city");
  await settle(page);
  const hits = urls.filter((p) => p !== "/city" && /three|rapier|gsap|src\/city/i.test(p));
  expect(hits).toEqual([]);
});

test("no form on /city", async ({ page }) => {
  await page.goto("/city");
  await settle(page);
  await expect(page.locator("form, input, textarea, select")).toHaveCount(0);
});
