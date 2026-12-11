// Motion: reduced-motion is honoured; the car follows the road and faces the scroll direction.
import { test, expect, ROUTES } from "./fixtures";

for (const route of ROUTES) {
  test(`reduced motion ${route}: nothing animates`, async ({ page, meta }) => {
    test.skip(meta.theme === "night", "once per width");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(route);
    // scrollBy, not mouse.wheel: mobile WebKit has no wheel events, and the scroll is what triggers animations.
    await page.evaluate(() => window.scrollBy(0, 1500));
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (a) =>
              a.playState === "running" && Number(a.effect?.getComputedTiming().duration ?? 0) > 0,
          ).length,
    );
    expect(running, "running animations with prefers-reduced-motion").toBe(0);
  });
}

test("drive car faces the scroll direction (drive-car[data-dir])", async ({ page, meta }) => {
  test.skip(meta.theme === "night", "once per width");
  await page.goto("/");
  const noCar = (await page.locator("drive-car, .drive-car, .drive-car2").count()) === 0;
  test.skip(noCar, "drive car not built yet (E4-S02)");
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        addEventListener("scroll", () => done(), { once: true });
        window.scrollBy(0, 1200);
      }),
  );
  await expect
    .poll(() => page.evaluate(() => document.querySelector("drive-car")?.getAttribute("data-dir")))
    .toBe("down");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(1190);
  // Let the scroll event for the first move fire before the second move starts.
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  await page.evaluate(() => window.scrollBy(0, -600));
  await expect
    .poll(() => page.evaluate(() => document.querySelector("drive-car")?.getAttribute("data-dir")))
    .toBe("up");
});
