// E1-S06: SiteHeader + SiteFooter on every public route: links, active nav, mailto, keyboard, axe.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { test, expect, settle, skipTabOnMacWebkit } from "../fixtures";
import type { Page } from "@playwright/test";

const ROUTES = [
  "/",
  "/services",
  "/how-we-work",
  "/why",
  "/city",
  "/free-ai-checklist",
  "/privacy",
  "/terms",
  "/404",
] as const;
const NAV_ROUTES = ["/services", "/how-we-work", "/why", "/city"];
const LEGAL = ["/free-ai-checklist", "/privacy", "/terms"];

// The address comes from the single source of truth, never typed here.
const siteYaml = readFileSync(join(process.cwd(), "src/content/site.yaml"), "utf8");
const EMAIL = /^email:\s*(\S+)/m.exec(siteYaml)?.[1] ?? "";

async function open(page: Page, route: string, theme: string) {
  await page.goto(route);
  await settle(page);
  await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
}

test("site.yaml email is read", () => {
  expect(EMAIL).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]+$/i);
});

for (const route of ROUTES) {
  test.describe(`route ${route}`, () => {
    test.beforeEach(async ({ page, meta }) => open(page, route, meta.theme));

    test("header and footer are present once", async ({ page }) => {
      await expect(page.locator("header.site-header")).toHaveCount(1);
      await expect(page.locator("footer.site-footer")).toHaveCount(1);
      await expect(page.locator("header.site-header")).toBeVisible();
      await expect(page.locator("footer.site-footer")).toBeVisible();
    });

    test("every nav and footer link resolves with 200", async ({ page }) => {
      const hrefs = await page
        .locator("header a[href], footer a[href]")
        .evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
      const internal = [...new Set(hrefs.filter((h) => h.startsWith("/")))];
      expect(internal.length).toBeGreaterThan(0);
      for (const h of internal) {
        const res = await page.request.get(h);
        expect(res.status(), h).toBe(200);
      }
    });

    test("aria-current marks the route in the nav", async ({ page }) => {
      const nav = page.locator("header nav a[aria-current]");
      if (NAV_ROUTES.includes(route)) {
        await expect(nav).toHaveCount(1);
        await expect(nav).toHaveAttribute("aria-current", "page");
        await expect(nav).toHaveAttribute("href", route);
      } else {
        await expect(nav).toHaveCount(0);
      }
      if (route === "/") {
        await expect(page.locator('header a[aria-current="page"]')).toHaveAttribute("href", "/");
      }
    });

    test("every email link is mailto with the site address", async ({ page }) => {
      const cta = page.locator("header .site-header__cta");
      await expect(cta).toHaveAttribute("href", `mailto:${EMAIL}`);
      await expect(cta).toHaveText("Email us");
      const mails = page.locator('header a[href^="mailto:"], footer a[href^="mailto:"]');
      expect(await mails.count()).toBeGreaterThanOrEqual(2);
      for (const href of await mails.evaluateAll((as) => as.map((a) => a.getAttribute("href")))) {
        expect(href).toBe(`mailto:${EMAIL}`);
      }
      const labelled = page.getByRole("link", { name: /^email us$/i });
      for (const href of await labelled.evaluateAll((as) =>
        as.map((a) => a.getAttribute("href")),
      )) {
        expect(href).toBe(`mailto:${EMAIL}`);
      }
    });

    test("skip link is first Tab stop and moves focus to main", async ({ page, browserName }) => {
      skipTabOnMacWebkit(browserName);
      await page.keyboard.press("Tab");
      const skip = page.locator("a.skip-link");
      await expect(skip).toBeFocused();
      await expect(skip).toBeVisible();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/#main$/);
      const inMain = await page.evaluate(() => {
        const a = document.activeElement;
        const m = document.getElementById("main");
        return !!m && !!a && (a === m || m.contains(a));
      });
      expect(inMain).toBe(true);
    });

    test("main has no tabindex attribute on load", async ({ page }) => {
      await expect(page.locator("main#main")).not.toHaveAttribute("tabindex", /.*/);
    });

    test("keyboard order: logo, nav, theme toggle, Email us", async ({ page, browserName }) => {
      skipTabOnMacWebkit(browserName);
      const navVisible = await page.locator("header nav").isVisible();
      const navCount = await page.locator("header nav a").count();
      const expected = [
        "logo",
        ...(navVisible ? Array(navCount).fill("nav") : []),
        "toggle",
        "cta",
      ];
      await page.keyboard.press("Tab"); // skip link
      const seen: string[] = [];
      for (let i = 0; i < expected.length; i++) {
        await page.keyboard.press("Tab");
        seen.push(
          await page.evaluate(() => {
            const a = document.activeElement as HTMLElement | null;
            if (!a) return "none";
            if (a.closest(".site-header__logo")) return "logo";
            if (a.closest("header nav")) return "nav";
            if (a.closest("theme-toggle")) return "toggle";
            if (a.closest(".site-header__cta")) return "cta";
            return a.tagName;
          }),
        );
      }
      expect(seen).toEqual(expected);
    });

    test("header targets are at least 44px", async ({ page }) => {
      const sels = [
        ".site-header__logo",
        "header theme-toggle button",
        ".site-header__cta",
        "header nav a",
      ];
      for (const sel of sels) {
        const loc = page.locator(sel);
        for (let i = 0; i < (await loc.count()); i++) {
          const b = await loc.nth(i).boundingBox();
          if (!b) continue; // hidden (nav under 600)
          expect(b.height, `${sel} #${i} height`).toBeGreaterThanOrEqual(44);
          expect(b.width, `${sel} #${i} width`).toBeGreaterThanOrEqual(44);
        }
      }
    });

    test("no horizontal scroll", async ({ page }) => {
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over).toBeLessThanOrEqual(0);
    });

    test("axe: header and footer have 0 violations", async ({ page }) => {
      const r = await new AxeBuilder({ page }).include("header").include("footer").analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    });

    if (LEGAL.includes(route)) {
      test("footer target page is noindex; legal drafts show the banner", async ({ page }) => {
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
        // The checklist is a coming-soon placeholder; the draft banner belongs to the legal drafts.
        if (route !== "/free-ai-checklist") {
          await expect(page.locator("main").getByText(/draft/i).first()).toBeVisible();
        }
      });
    }
  });
}

test("phone: nav is hidden and footer columns link to the main pages", async ({ page, meta }) => {
  test.skip(meta.width >= 600, "phone checks run on the 390 projects only");
  await open(page, "/", meta.theme);
  await expect(page.locator("header nav")).toBeHidden();
  for (const h of ["/services", "/how-we-work", "/why"]) {
    await expect(page.locator(`footer .site-footer__cols a[href="${h}"]`).first()).toBeVisible();
  }
});

test("wide screens show the nav", async ({ page, meta }) => {
  test.skip(meta.width < 600, "nav checks run on tablet and wider projects only");
  await open(page, "/", meta.theme);
  await expect(page.locator("header nav")).toBeVisible();
});
