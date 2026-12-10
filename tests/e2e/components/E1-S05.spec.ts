// E1-S05: base components on /dev/components, day + night, every width.
import AxeBuilder from "@axe-core/playwright";
import { test, expect, settle, skipTabOnMacWebkit } from "../fixtures";
import type { Locator, Page } from "@playwright/test";

const ROUTE = "/dev/components";
const id = (page: Page, t: string) => page.locator(`[data-testid="${t}"]`);

test.beforeEach(async ({ page, meta }) => {
  await page.goto(ROUTE);
  await settle(page);
  await page.evaluate((t) => (document.documentElement.dataset.theme = t), meta.theme);
});

const ENABLED = ["button-primary", "button-secondary", "button-link", "button-long"] as const;
const DISABLED = ["button-primary-disabled", "button-secondary-disabled"] as const;

test.describe("render", () => {
  test("page basics: noindex, sample label, one h1", async ({ page }) => {
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(id(page, "sample-label")).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
  });

  test("link button is <a> with mailto; others are <button type=button>", async ({ page }) => {
    const link = id(page, "button-link");
    expect(await link.evaluate((e) => e.tagName)).toBe("A");
    await expect(link).toHaveAttribute("href", "mailto:name@example.com");
    for (const t of ["button-primary", "button-secondary", "button-long"]) {
      expect(await id(page, t).evaluate((e) => e.tagName)).toBe("BUTTON");
      await expect(id(page, t)).toHaveAttribute("type", "button");
    }
  });

  test("disabled buttons are disabled", async ({ page }) => {
    for (const t of DISABLED) {
      await expect(id(page, t)).toBeDisabled();
      expect(await id(page, t).evaluate((e) => e.tagName)).toBe("BUTTON");
    }
    for (const t of ENABLED) await expect(id(page, t)).toBeEnabled();
  });

  test("decorative HandNote is aria-hidden", async ({ page }) => {
    await expect(id(page, "hand-note-short")).toHaveAttribute("aria-hidden", "true");
    await expect(id(page, "hand-note-long")).toHaveAttribute("aria-hidden", "true");
  });

  test("no console errors or foreign requests", async ({
    page,
    consoleErrors,
    foreignRequests,
  }) => {
    await page.reload();
    await settle(page);
    expect(consoleErrors).toEqual([]);
    expect(foreignRequests).toEqual([]);
  });
});

test.describe("layout", () => {
  test("interactive samples are at least 44x44", async ({ page }) => {
    for (const t of [...ENABLED, ...DISABLED]) {
      const box = await id(page, t).boundingBox();
      expect(box, t).not.toBeNull();
      expect(box!.width, `${t} width`).toBeGreaterThanOrEqual(44);
      expect(box!.height, `${t} height`).toBeGreaterThanOrEqual(44);
    }
  });

  test("long-text samples do not overflow their container", async ({ page }) => {
    for (const t of [
      "glass-card-long",
      "button-long",
      "pill-long",
      "hand-note-long",
      "glass-card-short",
      "pill-ink",
    ]) {
      const loc = id(page, t);
      const r = await loc.evaluate((el) => {
        const p = el.parentElement!.getBoundingClientRect();
        const b = el.getBoundingClientRect();
        return {
          over: el.scrollWidth - el.clientWidth,
          left: b.left - p.left,
          right: b.right - p.right,
        };
      });
      expect(r.over, `${t} scrollWidth`).toBeLessThanOrEqual(1);
      expect(r.right, `${t} right edge`).toBeLessThanOrEqual(8); // HandNote is rotated: small tolerance
      expect(r.left, `${t} left edge`).toBeGreaterThanOrEqual(-8);
    }
    const doc = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(doc, "page horizontal scroll").toBeLessThanOrEqual(1);
  });
});

test.describe("keyboard", () => {
  test("Tab reaches every enabled button/link, with a visible focus outline", async ({
    page,
    browserName,
  }) => {
    skipTabOnMacWebkit(browserName);
    const seen = new Set<string>();
    for (let i = 0; i < 40 && seen.size < ENABLED.length; i++) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return null;
        const cs = getComputedStyle(el);
        return {
          tid: el.getAttribute("data-testid"),
          width: parseFloat(cs.outlineWidth),
          style: cs.outlineStyle,
          fv: el.matches(":focus-visible"),
        };
      });
      if (info?.tid && (ENABLED as readonly string[]).includes(info.tid)) {
        seen.add(info.tid);
        expect(info.fv, `${info.tid} :focus-visible`).toBe(true);
        expect(info.style, `${info.tid} outline style`).not.toBe("none");
        expect(info.width, `${info.tid} outline width`).toBeGreaterThan(0);
      }
      if (info?.tid && (DISABLED as readonly string[]).includes(info.tid))
        throw new Error(`disabled ${info.tid} received focus`);
    }
    expect([...seen].sort()).toEqual([...ENABLED].sort());
  });
});

async function snapshotStyle(loc: Locator) {
  return loc.evaluate((e) => {
    const c = getComputedStyle(e);
    return `${c.transform}|${c.boxShadow}|${c.backgroundColor}`;
  });
}

test.describe("motion", () => {
  test("hover changes transform, shadow or background", async ({ page, meta }) => {
    test.skip(meta.width < 1024, "hover checks run on pointer widths (>= 1024) only");
    for (const t of ["button-primary", "button-secondary", "button-link"]) {
      const b = id(page, t);
      await b.scrollIntoViewIfNeeded();
      const before = await snapshotStyle(b);
      await b.hover();
      await expect
        .poll(() => snapshotStyle(b), { message: `${t} hover`, timeout: 2000 })
        .not.toBe(before);
    }
  });

  test("reduced motion: no transition, no hover movement", async ({ page, meta }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const t of [...ENABLED, ...DISABLED]) {
      const d = await id(page, t).evaluate((e) => getComputedStyle(e).transitionDuration);
      expect(
        d.split(",").every((x) => parseFloat(x) === 0),
        `${t} transition ${d}`,
      ).toBe(true);
    }
    if (meta.width >= 1024) {
      const b = id(page, "button-primary");
      await b.hover();
      expect(await b.evaluate((e) => getComputedStyle(e).transform)).toMatch(
        /^none$|matrix\(1, 0, 0, 1, 0, 0\)/,
      );
    }
  });
});

test.describe("a11y", () => {
  test("axe: no violations on main", async ({ page }) => {
    const r = await new AxeBuilder({ page }).include("main").analyze();
    expect(
      r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
    ).toEqual([]);
  });
});
