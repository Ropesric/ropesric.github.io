import { test, expect } from "@playwright/test";

const routes = ["/", "/services", "/how-we-work", "/why", "/city"];

for (const route of routes) {
  test(`guardrails and keyboard on ${route}`, async ({ page }) => {
    const external: string[] = [];
    const errors: string[] = [];
    page.on("request", (r) => {
      if (!r.url().startsWith("http://localhost")) external.push(r.url());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(route);
    await expect(page.locator("form, input, textarea")).toHaveCount(0);
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/[$€£]\s?\d|\d+\s?%|testimonial/i);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    expect(external).toEqual([]);
    expect(errors).toEqual([]);
  });
}
