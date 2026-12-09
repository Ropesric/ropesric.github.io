// E1-S03: self-hosted fonts, no third-party font CDN, CLS under 0.05.
import { test, expect, ROUTES, settle } from "../fixtures";

for (const route of ROUTES) {
  test.describe(`fonts ${route}`, () => {
    test("computed fonts are Jost (h1) and DM Sans (body), actually loaded", async ({ page }) => {
      await page.goto(route);
      await settle(page);
      const r = await page.evaluate(async () => {
        await document.fonts.ready;
        // Pages may not render body text yet; explicitly load so check() proves the file is real, not fallback.
        await Promise.all([document.fonts.load("1em Jost"), document.fonts.load('1em "DM Sans"')]);
        const h1 = document.querySelector("h1");
        return {
          h1: h1 ? getComputedStyle(h1).fontFamily : null,
          body: getComputedStyle(document.body).fontFamily,
          jost: document.fonts.check("1em Jost"),
          dm: document.fonts.check('1em "DM Sans"'),
        };
      });
      expect(r.h1, "h1 present").not.toBeNull();
      expect(r.h1!.replace(/["']/g, "")).toMatch(/^Jost\b/);
      expect(r.body.replace(/["']/g, "")).toMatch(/^DM Sans\b/);
      expect(r.jost).toBe(true);
      expect(r.dm).toBe(true);
    });

    test("font requests are same-origin and never hit Google font hosts", async ({
      page,
      baseURL,
    }) => {
      const origin = new URL(baseURL!).origin;
      const all: string[] = [];
      const fonts: string[] = [];
      page.on("request", (req) => {
        all.push(req.url());
        if (req.resourceType() === "font" || new URL(req.url()).pathname.endsWith(".woff2"))
          fonts.push(req.url());
      });
      await page.goto(route);
      await settle(page);
      expect(fonts.length, "at least one font fetched").toBeGreaterThan(0);
      for (const u of fonts) expect(new URL(u).origin).toBe(origin);
      const cdn = all.filter((u) => /fonts\.(googleapis|gstatic)\.com/.test(u));
      expect(cdn).toEqual([]);
    });
  });
}

test("home preloads Jost and DM Sans with crossorigin", async ({ page }) => {
  await page.goto("/");
  const links = await page.$$eval('link[rel="preload"][as="font"]', (els) =>
    els.map((e) => ({
      href: e.getAttribute("href"),
      crossorigin: e.hasAttribute("crossorigin"),
    })),
  );
  for (const key of ["jost", "dm-sans"]) {
    const l = links.find((x) => x.href?.includes(key));
    expect(l, `preload for ${key}`).toBeTruthy();
    expect(l!.crossorigin).toBe(true);
  }
});

test("home CLS stays under 0.05", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    const w = window as unknown as { __cls: number };
    w.__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[])
        if (!e.hadRecentInput) w.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await settle(page);
  await page.waitForTimeout(500);
  const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
  console.log(`CLS=${cls}`);
  expect(cls).toBeLessThan(0.05);
});
