// E4-S03: axe in both themes, the reduced-motion final state, and an unchanged Tab order with reveals on.
import AxeBuilder from "@axe-core/playwright";
import { test, expect, settle, skipTabOnMacWebkit } from "../fixtures";

const STOP = '[data-testid="home-stop"]';

async function scrollThrough(page: import("@playwright/test").Page) {
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let y = 0; y <= max + 500; y += 500) {
    await page.evaluate((v) => scrollTo(0, v), Math.min(y, max));
    await page.waitForTimeout(50);
  }
}

test("axe: no serious or critical violations with every stop revealed, day and night", async ({
  page,
}) => {
  await page.goto("/");
  await settle(page);
  await scrollThrough(page);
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

for (const scheme of ["light", "dark"] as const) {
  test(`reduced motion (${scheme}): axe clean, final static state, nothing hidden or moving`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: scheme });
    await page.goto("/");
    await settle(page);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id),
    ).toEqual([]);
    const state = await page.evaluate((sel) => {
      const parts = [
        ...document.querySelectorAll(`${sel} .stop-scene__art, ${sel} .stop-scene__text`),
      ];
      return {
        count: parts.length,
        hidden: parts.filter((p) => {
          const cs = getComputedStyle(p);
          return cs.opacity !== "1" || cs.visibility === "hidden" || cs.display === "none";
        }).length,
        running: document
          .getAnimations()
          .filter((a) => a.playState === "running")
          .filter((a) => (a.effect as KeyframeEffect | null)?.target?.closest?.(".stop-scene"))
          .length,
      };
    }, STOP);
    expect(state.count).toBe(8);
    expect(state.hidden).toBe(0);
    expect(state.running).toBe(0);
  });
}

test("scene art stays aria-hidden and loop parts add no focus stops", async ({ page }) => {
  await page.goto("/");
  await settle(page);
  const info = await page.evaluate(() => {
    const svgs = [...document.querySelectorAll(".stop-scene__svg")];
    const loops = [...document.querySelectorAll(".stop-scene__svg [data-loop]")];
    return {
      svgs: svgs.length,
      exposed: svgs.filter((s) => s.getAttribute("aria-hidden") !== "true").length,
      focusable: loops.filter((l) => l.matches("a, button, [tabindex]")).length,
    };
  });
  expect(info.svgs).toBe(4);
  expect(info.exposed).toBe(0);
  expect(info.focusable).toBe(0);
});

test("keyboard: Tab order is unchanged and focus never lands on hidden content", async ({
  page,
  browserName,
}) => {
  skipTabOnMacWebkit(browserName);
  await page.goto("/");
  await settle(page);
  const seq: string[] = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(30);
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      let o = 1;
      for (let n: Element | null = el; n; n = n.parentElement)
        o *= parseFloat(getComputedStyle(n).opacity);
      let zone = "other";
      if (el.closest("header")) zone = "header";
      else if (el.closest("footer")) zone = "footer";
      else if (el.dataset.testid === "city-gate") zone = "gate";
      else if (el.dataset.testid === "cta-email") zone = "email";
      else if (el.classList.contains("home-stop__link")) zone = "stop";
      else if (el.getAttribute("href") === "#journey") zone = "hero";
      return { zone, opacity: o, label: (el.textContent ?? "").trim().slice(0, 30) };
    });
    if (!info) continue;
    await page.waitForTimeout(0);
    expect(info.opacity, `focused "${info.label}" is visible`).toBeGreaterThan(0.99);
    seq.push(info.zone);
    if (info.zone === "footer" && seq.includes("email")) break;
  }
  const order = seq.filter((z) => z !== "other");
  expect(order[0]).toBe("header");
  expect(seq.indexOf("hero")).toBeGreaterThan(seq.lastIndexOf("header"));
  expect(seq.filter((z) => z === "stop")).toHaveLength(4);
  expect(seq.slice(seq.lastIndexOf("stop") + 1).slice(0, 3)).toEqual(["gate", "email", "footer"]);
});
