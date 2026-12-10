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

test("a deep unknown path (/a/very/long/missing/path) gets the 404 content", async ({ page }) => {
  const res = await page.goto("/a/very/long/missing/path");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText(site.pages.notFound.heading);
});

test("descriptions are unique across public pages", () => {
  const d = ["home", "services", "howWeWork", "why", "city"].map((k) => site.pages[k].description);
  expect(new Set(d).size).toBe(d.length);
});

// T3: SEO head. Page values come from site.yaml; shape rules are asserted here.
const PUBLIC_PAGES = [
  { path: "/", key: "home" },
  { path: "/services", key: "services" },
  { path: "/how-we-work", key: "howWeWork" },
  { path: "/why", key: "why" },
  { path: "/city", key: "city" },
] as const;

test.describe("SEO head on public pages", () => {
  const titles = new Set<string>();
  for (const { path, key } of PUBLIC_PAGES) {
    test(`${path} has a unique title, absolute canonical, OG and Twitter tags`, async ({
      page,
    }) => {
      const meta = site.pages[key];
      await page.goto(path);
      await expect(page).toHaveTitle(meta.title);
      expect(titles.has(meta.title)).toBe(false);
      titles.add(meta.title);
      const canonical = `https://ropesric.com${path}`;
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        meta.description,
      );
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        "content",
        meta.title,
      );
      await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
        "content",
        meta.description,
      );
      await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonical);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        `https://ropesric.com${meta.ogImage}`,
      );
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        "content",
        "summary_large_image",
      );
      await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
        "content",
        `https://ropesric.com${meta.ogImage}`,
      );
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    });
  }

  for (const path of ["/dev/tokens", "/dev/components", "/dev/scenes", "/privacy", "/terms"]) {
    test(`${path} is noindex with no OG or canonical`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page.locator('meta[property^="og:"]')).toHaveCount(0);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    });
  }

  test("404 has noindex and no OG tags", async ({ page }) => {
    await page.goto("/404");
    await expect(page.locator('meta[property^="og:"]')).toHaveCount(0);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveCount(0);
  });
});

// T4: share images, sitemap and robots.
test.describe("OG images, sitemap and robots", () => {
  for (const { key } of PUBLIC_PAGES) {
    test(`${key} og image exists in dist and is served`, async ({ request }) => {
      const ogPath: string = site.pages[key].ogImage;
      expect(existsSync(join(process.cwd(), "dist", ogPath))).toBe(true);
      const res = await request.get(ogPath);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toContain("image/png");
    });
  }

  test("sitemap leaves out privacy, terms and the free checklist", async ({ request }) => {
    const body = await (await request.get("/sitemap-0.xml")).text();
    for (const p of ["/privacy", "/terms", "/free-ai-checklist"]) expect(body).not.toContain(p);
  });

  test("sitemap lists the 5 public pages and not 404, dev or draft pages", async ({ request }) => {
    const index = await request.get("/sitemap-index.xml");
    expect(index.status()).toBe(200);
    expect(await index.text()).toContain("sitemap-0.xml");
    const res = await request.get("/sitemap-0.xml");
    expect(res.status()).toBe(200);
    const locs = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.sort()).toEqual(
      PUBLIC_PAGES.map(({ path }) => `https://ropesric.com${path}`).sort(),
    );
  });

  test("robots.txt allows the site, keeps /dev/ out and links the sitemap", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toMatch(/^User-agent: \*$/m);
    expect(body).toMatch(/^Allow: \/$/m);
    expect(body).toMatch(/^Disallow: \/dev\/$/m);
    expect(body).toMatch(/^Sitemap: https:\/\/ropesric\.com\/sitemap-index\.xml$/m);
  });
});
