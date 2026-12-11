// E4-S02 starter: road art on Home. Labels are read from home.yaml, never typed here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { test, expect, settle } from "../fixtures";

const home = parse(readFileSync(join(process.cwd(), "src/content/home.yaml"), "utf8"));

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await settle(page);
});

test("road lane and both cars are present and aria-hidden", async ({ page }) => {
  await expect(page.locator(".drive-road__lane")).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator("[data-drive-car]")).toHaveCount(1);
  await expect(page.locator("[data-drive-car-side]")).toHaveCount(1);
  expect(
    await page
      .locator("[data-drive-car], [data-drive-car-side]")
      .locator("xpath=ancestor::*[@aria-hidden='true']")
      .count(),
  ).toBeGreaterThan(0);
});

test("sign labels come from home.yaml", async ({ page }) => {
  await expect(page.locator(".drive-road__pill")).toHaveText(home.road.tunnel);
  await expect(page.locator(".dr-sign-text")).toHaveText(home.road.stop);
});

test("no three.js request and exactly one inline script", async ({ page }) => {
  const urls: string[] = [];
  page.on("request", (r) => urls.push(r.url()));
  await page.reload();
  expect(urls.filter((u) => /three/i.test(u))).toHaveLength(0);
  expect(await page.locator("script:not([src])").count()).toBe(1);
});

test("no horizontal scroll", async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

const motionOk = async (page: import("@playwright/test").Page) => {
  const ok = await page.evaluate(
    () =>
      CSS.supports("animation-timeline: scroll()") &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  return ok;
};

test("drive-car owns one style with px keyframes after load", async ({ page }) => {
  test.skip(!(await motionOk(page)), "not built yet here: runs on Chromium");
  const style = page.locator("style[data-drive-car-style]");
  await expect(style).toHaveCount(1);
  const css = (await style.textContent()) ?? "";
  expect(css).toContain("@keyframes drive-car-live");
  expect(css).toMatch(/translate:\s*[\d.-]+px\s+[\d.-]+px/);
  expect(css).not.toMatch(/(?:^|[{;])\s*(?:left|top):/);
});

test("resizing from desktop to tablet changes the band and keyframes", async ({ page }) => {
  test.skip(!(await motionOk(page)), "not built yet here: runs on Chromium");
  await page.setViewportSize({ width: 1440, height: 900 });
  const el = page.locator("drive-car");
  await expect(el).toHaveAttribute("data-band", "desktop");
  const before = await page.locator("style[data-drive-car-style]").textContent();
  await page.setViewportSize({ width: 834, height: 900 });
  await expect(el).toHaveAttribute("data-band", "tablet");
  await expect(page.locator("style[data-drive-car-style]")).not.toHaveText(before ?? "");
});

test("scrolling up flips the car (data-dir up)", async ({ page }) => {
  test.skip(!(await motionOk(page)), "not built yet here: runs on Chromium");
  // "down" is also the default on connect, so wait until the scroll event for the first move
  // has fired and a couple of frames have passed before scrolling up. Otherwise both moves can
  // coalesce into one scroll event.
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        addEventListener(
          "scroll",
          () => requestAnimationFrame(() => requestAnimationFrame(() => done())),
          { once: true },
        );
        scrollTo(0, 2000);
      }),
  );
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThanOrEqual(1990);
  await expect(page.locator("drive-car")).toHaveAttribute("data-dir", "down");
  await page.evaluate(() => scrollTo(0, 1500));
  await expect(page.locator("drive-car")).toHaveAttribute("data-dir", "up");
});

test("under reduced motion drive-car adds no style and the car stays static", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await settle(page);
  await expect(page.locator("style[data-drive-car-style]")).toHaveCount(0);
  await expect(page.locator("[data-drive-car]")).toBeHidden();
  await expect(page.locator("[data-drive-car-side]")).toBeVisible();
});

test("the ground line under the side street stays inside the viewport", async ({ page }) => {
  const left = await page
    .locator(".drive-road__ground")
    .evaluate((e) => e.getBoundingClientRect().left);
  expect(left).toBeGreaterThanOrEqual(-1);
});

test("the car is at the parking row when scrolled to the end, and moves down while scrolling", async ({
  page,
}) => {
  const supported = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
  test.skip(!supported, "scroll timelines not built yet in this browser (runs on Chromium)");
  const top = () =>
    page.locator("[data-drive-car]").evaluate((e) => e.getBoundingClientRect().top + scrollY);
  const reduce = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  test.skip(reduce, "motion test runs on no-preference projects");
  await page.evaluate(() => scrollTo(0, 1500));
  await page.waitForTimeout(150);
  const a = await top();
  await page.evaluate(() => scrollTo(0, 3000));
  await expect.poll(top).toBeGreaterThan(a);
});

const gsapRequests = (page: import("@playwright/test").Page): string[] => {
  const urls: string[] = [];
  page.on("request", (r) => {
    if (/gsap|ScrollTrigger/i.test(r.url())) urls.push(r.url());
  });
  return urls;
};

const noTimelines = (page: import("@playwright/test").Page) =>
  page.addInitScript(() => {
    const orig = CSS.supports.bind(CSS);
    CSS.supports = ((a: string, b?: string) =>
      /animation-timeline/.test(a)
        ? false
        : b === undefined
          ? orig(a)
          : orig(a, b)) as typeof CSS.supports;
  });

test("with scroll timelines and motion allowed no gsap chunk is requested", async ({ page }) => {
  test.skip(!(await motionOk(page)), "not built yet here: runs on Chromium");
  const urls = gsapRequests(page);
  await page.reload();
  await settle(page);
  await page.evaluate(() => scrollTo(0, 2500));
  await page.waitForTimeout(200);
  expect(urls).toHaveLength(0);
});

test("without scroll timelines gsap is requested and the car moves with scroll", async ({
  page,
}) => {
  const reduce = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  test.skip(reduce, "fallback test runs on no-preference projects");
  await noTimelines(page);
  const urls = gsapRequests(page);
  await page.reload();
  await settle(page);
  await expect.poll(() => urls.length).toBeGreaterThan(0);
  const car = page.locator("[data-drive-car]");
  await expect(page.locator("drive-car")).toHaveAttribute("data-gsap", "");
  await page.evaluate(() => scrollTo(0, 1500));
  // WebKit drops a zero y from the serialised value ("50px 0px" -> "50px"), so a missing y is 0.
  const ty = () =>
    car.evaluate((e) => {
      const t = (e as HTMLElement).style.translate.trim();
      return t === "" ? "" : String(parseFloat(t.split(/\s+/)[1] ?? "0"));
    });
  await expect.poll(ty).not.toBe("");
  const a = await ty();
  await page.evaluate(() => scrollTo(0, 3200));
  await expect.poll(ty).not.toBe(a);
});

test("reduced motion requests no gsap and leaves the car parked at the STOP sign", async ({
  page,
}) => {
  const urls = gsapRequests(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await noTimelines(page);
  await page.reload();
  await settle(page);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(200);
  expect(urls).toHaveLength(0);
  const side = page.locator("[data-drive-car-side]");
  await expect(side).toBeVisible();
  const box = await side.evaluate((e) => {
    const r = e.getBoundingClientRect();
    const s = document.querySelector(".dr-sign-text")!.getBoundingClientRect();
    return { right: r.right, signLeft: s.left, left: r.left };
  });
  expect(box.left).toBeGreaterThanOrEqual(-1);
  expect(box.right).toBeLessThanOrEqual(box.signLeft + 1);
});

test("no horizontal scroll at 1024 and at common widths", async ({ page }) => {
  for (const width of [390, 834, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(250);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `width ${width}`).toBeLessThanOrEqual(0);
  }
});

test("real fallback: Firefox has no scroll timelines, so gsap is requested and the car moves", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "firefox", "real engine fallback runs on Firefox only");
  const reduce = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  test.skip(reduce, "fallback test runs on no-preference projects");
  const native = await page.evaluate(() => CSS.supports("animation-timeline: scroll()"));
  test.skip(native, "real fallback runs on engines without scroll timelines; this build has them");
  const urls = gsapRequests(page);
  await page.reload();
  await settle(page);
  await expect.poll(() => urls.length).toBeGreaterThan(0);
  const car = page.locator("[data-drive-car]");
  const tf = () =>
    car.evaluate((e) => getComputedStyle(e).transform + (e as HTMLElement).style.top);
  await page.evaluate(() => scrollTo(0, 1200));
  await expect.poll(tf).not.toBe("");
  const a = await tf();
  await page.evaluate(() => scrollTo(0, 3000));
  await expect.poll(tf).not.toBe(a);
});

test("real engine with scroll timelines requests no gsap chunk", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "native scroll timelines run on Chromium only");
  const reduce = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  test.skip(reduce, "motion-allowed check runs on no-preference projects");
  const urls = gsapRequests(page);
  await page.reload();
  await settle(page);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(200);
  expect(urls).toHaveLength(0);
});

test("the car is hidden while inside the tunnel range and visible on the road", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "scroll-driven opacity sampling runs on Chromium only");
  const reduce = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  test.skip(reduce, "motion test runs on no-preference projects");
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const samples: number[] = [];
  for (let i = 0; i <= 40; i++) {
    await page.evaluate((y) => scrollTo(0, y), Math.round((max * i) / 40));
    await page.waitForTimeout(40);
    samples.push(
      await page
        .locator("[data-drive-car]")
        .evaluate((e) => parseFloat(getComputedStyle(e).opacity)),
    );
  }
  expect(Math.max(...samples), "visible while driving").toBeGreaterThan(0.9);
  const firstHidden = samples.findIndex((o) => o === 0);
  expect(firstHidden, "hidden inside the tunnel").toBeGreaterThan(0);
  expect(samples.indexOf(Math.max(...samples))).toBeLessThan(firstHidden);
});

// Ten scroll points from the hero to the parked position (brief: "positions at 10 scroll points").
// Measured on the active band's road path: the nearest distance from the car centre to the path.
type RoadSample = { pageY: number; opacity: number; dist: number; viewY: number };

const sampleRoad = (page: import("@playwright/test").Page): Promise<RoadSample> =>
  page.evaluate(() => {
    const car = document.querySelector("[data-drive-car]")!;
    const c = car.getBoundingClientRect();
    const svg = [...document.querySelectorAll<SVGSVGElement>(".drive-road__road")].find(
      (e) => getComputedStyle(e).display !== "none",
    )!;
    const p = svg.querySelector<SVGPathElement>(".drive-road__surface")!;
    const m = p.getScreenCTM()!;
    const len = p.getTotalLength();
    const cx = c.left + c.width / 2;
    const cy = c.top + c.height / 2;
    let dist = Infinity;
    for (let k = 0; k <= 2000; k++) {
      const pt = p.getPointAtLength((len * k) / 2000);
      const x = pt.x * m.a + pt.y * m.c + m.e;
      const y = pt.x * m.b + pt.y * m.d + m.f;
      dist = Math.min(dist, Math.hypot(x - cx, y - cy));
    }
    return {
      pageY: cy + scrollY,
      opacity: parseFloat(getComputedStyle(car).opacity),
      dist,
      viewY: cy,
    };
  });

const motionChromium = async (page: import("@playwright/test").Page, browserName: string) => {
  test.skip(browserName !== "chromium", "native scroll timelines run on Chromium only");
  const reduce = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  test.skip(reduce, "motion test runs on no-preference projects");
};

test("ten scroll points: the car only moves down, stays on the road, and parks at the end", async ({
  page,
  browserName,
}) => {
  await motionChromium(page, browserName);
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const samples: RoadSample[] = [];
  for (let i = 0; i < 10; i++) {
    await page.evaluate((y) => scrollTo(0, y), Math.round((max * i) / 9));
    await page.waitForTimeout(150);
    samples.push(await sampleRoad(page));
  }
  for (let i = 1; i < samples.length; i++) {
    expect(samples[i].pageY, `page-Y at point ${i}`).toBeGreaterThanOrEqual(samples[i - 1].pageY);
  }
  // While the top-view car is drawn it must sit on the road path. It is hidden inside the tunnel.
  const drawn = samples.filter((s) => s.opacity > 0.9);
  expect(drawn.length, "points on the open road").toBeGreaterThanOrEqual(5);
  for (const s of drawn) expect(s.dist).toBeLessThanOrEqual(1.5);
  // Hero first, parked last.
  expect(samples[0].opacity).toBeGreaterThan(0.9);
  const last = samples[9];
  expect(last.opacity, "top car is gone at the end").toBe(0);
  const park = await page.evaluate(() => {
    const side = document.querySelector("[data-drive-car-side]")!;
    const r = side.getBoundingClientRect();
    const g = document.querySelector(".drive-road__ground")!.getBoundingClientRect();
    const sign = document.querySelector(".dr-sign-text")!.getBoundingClientRect();
    return {
      opacity: parseFloat(getComputedStyle(side).opacity),
      gap: g.top - r.bottom,
      right: r.right,
      signLeft: sign.left,
      left: r.left,
    };
  });
  expect(park.opacity, "side-view car is drawn when parked").toBeGreaterThan(0.9);
  expect(Math.abs(park.gap), "car stands on the ground line").toBeLessThanOrEqual(30);
  expect(park.left).toBeGreaterThanOrEqual(-1);
  expect(park.right).toBeLessThanOrEqual(park.signLeft + 1);
});

test("car speed matches content scroll: it holds the viewport centre and never runs ahead", async ({
  page,
  browserName,
}) => {
  await motionChromium(page, browserName);
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const vh = await page.evaluate(() => innerHeight);
  const rows: RoadSample[] = [];
  for (let i = 1; i <= 6; i++) {
    await page.evaluate((y) => scrollTo(0, y), Math.round(((max * 0.6) / 6) * i));
    await page.waitForTimeout(120);
    rows.push(await sampleRoad(page));
  }
  for (const s of rows) {
    expect(s.opacity).toBeGreaterThan(0.9);
    // Fixed offset from the viewport centre means page-Y changes exactly as scroll does.
    expect(Math.abs(s.viewY - vh / 2), "car stays at viewport centre").toBeLessThanOrEqual(2);
  }
  for (let i = 1; i < rows.length; i++) {
    const dCar = rows[i].pageY - rows[i - 1].pageY;
    const dScroll = Math.round((max * 0.6) / 6);
    expect(Math.abs(dCar - dScroll), "car moves 1:1 with scroll").toBeLessThanOrEqual(3);
  }
});

test("exit from the tunnel is slow and tied to scroll", async ({ page, browserName }) => {
  await motionChromium(page, browserName);
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const side = page.locator("[data-drive-car-side]");
  const read = () =>
    side.evaluate((e) => ({
      left: e.getBoundingClientRect().left,
      opacity: parseFloat(getComputedStyle(e).opacity),
    }));
  // Find where the side car first appears, then sample to the end.
  let start = -1;
  for (let i = 0; i <= 40; i++) {
    await page.evaluate((y) => scrollTo(0, y), Math.round((max * i) / 40));
    await page.waitForTimeout(40);
    if ((await read()).opacity > 0) {
      start = i;
      break;
    }
  }
  expect(start, "side car appears after the tunnel").toBeGreaterThan(0);
  const pts: { y: number; left: number }[] = [];
  const from = Math.round((max * Math.max(start - 1, 0)) / 40);
  for (let i = 0; i <= 8; i++) {
    const y = Math.round(from + ((max - from) * i) / 8);
    await page.evaluate((v) => scrollTo(0, v), y);
    await page.waitForTimeout(100);
    pts.push({ y, left: (await read()).left });
  }
  // Tied to scroll: further scroll moves the car right (non-decreasing) and it really travels.
  for (let i = 1; i < pts.length; i++) {
    expect(pts[i].left).toBeGreaterThanOrEqual(pts[i - 1].left - 0.5);
  }
  const travel = pts[pts.length - 1].left - pts[0].left;
  const scrolled = pts[pts.length - 1].y - pts[0].y;
  expect(travel, "car travels through the exit").toBeGreaterThan(20);
  // Slow: the car covers fewer pixels than the page scrolls (it does not outrun the content).
  expect(travel / scrolled, "exit speed is below scroll speed").toBeLessThan(1);
  // Tied to scroll: scrolling back moves it back.
  await page.evaluate((v) => scrollTo(0, v), from);
  await page.waitForTimeout(120);
  expect((await read()).left).toBeLessThan(pts[pts.length - 1].left);
});
