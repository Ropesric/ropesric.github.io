// E3-S01: Home axe in both themes, reduced-motion final layout, and the full keyboard tab order with visible focus.
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { test, expect, settle, skipTabOnMacWebkit } from "../fixtures";

const home = parse(readFileSync(join(process.cwd(), "src/content/home.yaml"), "utf8"));

test("axe: no serious or critical violations on / (project theme)", async ({ page }) => {
  await page.goto("/");
  await settle(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  const bad = violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s)`);
  expect(bad).toEqual([]);
});

test("axe: both themes on / when forced on this viewport", async ({ page }) => {
  await page.goto("/");
  await settle(page);
  for (const t of ["day", "night"]) {
    await page.evaluate((th) => (document.documentElement.dataset.theme = th), t);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const bad = violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${t}: ${v.id} (${v.impact}): ${v.nodes.length} node(s)`);
    expect(bad).toEqual([]);
  }
});

test("reduced motion: final static layout, nothing hidden or animating", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await settle(page);
  await expect(page.getByTestId("home-stop")).toHaveCount(4);
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running").length,
  );
  expect(running).toBe(0);
  for (const sel of [".home-closing", ".home-cta", "h1"]) {
    await expect(page.locator(sel).first()).toBeVisible();
    const op = await page
      .locator(sel)
      .first()
      .evaluate((el) => getComputedStyle(el).opacity);
    expect(op).toBe("1");
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("keyboard: header, hero link, 4 stop links, gate, email, footer, each with visible focus", async ({
  page,
  browserName,
}) => {
  skipTabOnMacWebkit(browserName);
  await page.goto("/");
  await settle(page);
  const seq: string[] = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const visible =
        (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
      let zone = "other";
      if (el.closest("header")) zone = "header";
      else if (el.closest("footer")) zone = "footer";
      else if (el.dataset.testid === "city-gate") zone = "gate";
      else if (el.dataset.testid === "cta-email") zone = "email";
      else if (el.classList.contains("home-stop__link")) zone = "stop";
      else if (el.getAttribute("href") === "#journey") zone = "hero";
      return { zone, visible, label: (el.textContent ?? "").trim().slice(0, 30) };
    });
    if (!info) continue;
    expect(info.visible, `focus ring on ${info.zone} "${info.label}"`).toBe(true);
    seq.push(info.zone);
    if (info.zone === "footer" && seq.includes("email")) break;
  }
  expect(seq.filter((z) => z !== "other")[0]).toBe("header");
  expect(seq.slice(0, 1)).not.toContain("hero");
  expect(seq.indexOf("hero")).toBeGreaterThan(seq.lastIndexOf("header"));
  expect(seq.indexOf("stop")).toBeGreaterThan(seq.indexOf("hero"));
  const stops = seq.filter((z) => z === "stop").length;
  expect(stops).toBe(home.stops.length);
  const tail = seq.slice(seq.lastIndexOf("stop") + 1);
  expect(tail.slice(0, 3)).toEqual(["gate", "email", "footer"]);
});
