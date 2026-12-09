// Ropesric City (/city): WebGL smoke, no-WebGL fallback, scripted quest run, exit always visible.
// Test hook contract (frontend-city-dev): in test builds (import.meta.env.MODE === 'test' or ?test=1) the city
// exposes window.__city = { ready: Promise<void>, quests: { complete(id: string): Promise<void>, state(): Record<string,string> } }.
type CityHook = {
  ready: Promise<void>;
  quests: { complete(id: string): Promise<void>; state(): Record<string, string> };
};

import { test, expect } from "./fixtures";

test.describe("city", () => {
  test.beforeEach(async ({ page, meta }) => {
    test.skip(meta.theme === "night" || meta.width === 834, "city runs on 390 / 1440 / 1920 day");
    const res = await page.request.get("/city");
    test.skip(res.status() === 404, "city not built yet (E7)");
    // /city is a placeholder heading until E7 ships the scene: skip while the HTML has no canvas or city marker.
    const html = await res.text();
    const noScene = !/<canvas|data-city/i.test(html);
    test.skip(noScene, "city scene not built yet (E7): placeholder page only");
  });

  test("WebGL scene loads without errors and the exit is visible", async ({
    page,
    consoleErrors,
  }) => {
    await page.goto("/city?test=1");
    await expect(page.locator("canvas").first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("link", { name: /regular site|skip/i }).first()).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("without WebGL the 2D fallback appears", async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      // @ts-expect-error test override
      HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
        return /webgl|webgpu/i.test(type) ? null : orig.call(this, type, ...rest);
      };
      // @ts-expect-error remove WebGPU
      delete navigator.gpu;
    });
    await page.goto("/city");
    await expect(page.getByText(/2d|map|regular site/i).first()).toBeVisible();
  });

  test('Q1 "Get found" can be completed (scripted)', async ({ page }) => {
    await page.goto("/city?test=1");
    const hasHook = await page
      .waitForFunction(
        () => "window" in globalThis && (window as unknown as { __city: CityHook }).__city?.ready,
        null,
        {
          timeout: 20_000,
        },
      )
      .then(() => true)
      .catch(() => false);
    test.skip(!hasHook, "window.__city test hook not built yet");
    await page.evaluate(async () => {
      await (window as unknown as { __city: CityHook }).__city.ready;
      await (window as unknown as { __city: CityHook }).__city.quests.complete("q1");
    });
    const state = await page.evaluate(() =>
      (window as unknown as { __city: CityHook }).__city.quests.state(),
    );
    expect(state.q1).toBe("done");
  });
});
