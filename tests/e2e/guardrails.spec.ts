// Product guardrails from CLAUDE.md / PRD: email-only CTA, no forms, no prices, no PII, no trackers, no console errors.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test, expect, ROUTES, CONTACT_EMAIL, settle } from "./fixtures";

for (const route of ROUTES) {
  test.describe(`guardrails ${route}`, () => {
    test("loads, one h1, no console errors, no third-party requests", async ({
      page,
      consoleErrors,
      foreignRequests,
    }) => {
      const res = await page.goto(route);
      expect(res?.status(), "HTTP status").toBe(200);
      await settle(page);
      await expect(page.locator("h1")).toHaveCount(1);
      const h1 = (await page.locator("h1").innerText()).trim().split(/\s+/).length;
      expect(h1, "H1 ≤ 8 words (PRD §6A)").toBeLessThanOrEqual(8);
      expect(consoleErrors, "console errors").toEqual([]);
      expect([...new Set(foreignRequests)], "requests to third-party hosts (privacy)").toEqual([]);
    });

    test("email is the only call to action: no forms, no inputs, no prices", async ({ page }) => {
      await page.goto(route);
      await expect(page.locator("form")).toHaveCount(0);
      await expect(page.locator("input:not([type=hidden]), textarea, select")).toHaveCount(0);
      const text = await page.locator("body").innerText();
      expect(text, "no prices on the site").not.toMatch(
        /(\$|CA\$|US\$|€|£)\s?\d|\b\d+\s?(\/|per\s)(mo|month|hr|hour)\b/i,
      );
      const ctas = page.getByRole("link", { name: /email|contact|talk to us|get in touch/i });
      for (const href of await ctas.evaluateAll((els) =>
        els.map((e) => e.getAttribute("href") ?? ""),
      )) {
        expect(href, "CTA must be a mailto link to the studio address").toMatch(
          new RegExp(`^mailto:${CONTACT_EMAIL.replace(/\./g, "\\.")}`),
        );
      }
    });

    test("no personal data in the page; external links are safe; images have alt text", async ({
      page,
    }) => {
      await page.goto(route);
      const html = await page.content();
      const emails = [...html.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g)].map(
        (m) => m[1],
      );
      expect(
        emails.filter((d) => !/(^|\.)(ropesric\.com|example\.(com|org))$/.test(d)),
        "only studio/example emails",
      ).toEqual([]);
      expect(html, "no real phone numbers (use 555-01xx)").not.toMatch(
        /\b[2-9]\d{2}[ .-](?!555)\d{3}[ .-]\d{4}\b/,
      );
      const unsafe = await page.locator("a[target=_blank]:not([rel*=noopener])").count();
      expect(unsafe, 'target=_blank links need rel="noopener"').toBe(0);
      const noAlt = await page.locator("img:not([alt])").count();
      expect(noAlt, "every <img> has alt (empty alt for decoration)").toBe(0);
    });
  });
}

test("home stays within the 300-word budget (PRD §6A)", async ({ page }) => {
  await page.goto("/");
  const words = (await page.locator("main").innerText()).split(/\s+/).filter(Boolean).length;
  expect(words).toBeLessThanOrEqual(300);
});

test("unknown routes show the 404 page", async ({ page }) => {
  // Skipped until src/pages/404.astro exists (E1 layout work): with no custom page the preview server returns a bare 404.
  const no404 = !existsSync(join(process.cwd(), "dist", "404.html"));
  test.skip(no404, "404 page not built yet (no dist/404.html)");
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("link", { name: /home|back/i }).first()).toBeVisible();
});
