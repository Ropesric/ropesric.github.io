// E3-S02: reduced motion shows each card's final state (text read from home.yaml).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { test, expect, settle } from "../fixtures";

const home = parse(readFileSync(resolve(process.cwd(), "src/content/home.yaml"), "utf8")) as {
  stops: { mock: string[] }[];
};
const mock = (i: number) => home.stops[i]!.mock;

test.use({ reducedMotion: "reduce" });

test.beforeEach(async ({ page }) => {
  await page.goto("/dev/scenes");
  await settle(page);
});

test("no card animates", async ({ page }) => {
  for (const n of ["enquiries", "order", "chat", "handbook"]) {
    const card = page.locator(`[data-testid="card-${n}"]`);
    const names = await card.evaluate((el) =>
      [...el.querySelectorAll<HTMLElement>("*")]
        .map((e) => getComputedStyle(e).animationName)
        .filter((a) => a !== "none"),
    );
    expect(names, n).toEqual([]);
    expect(await card.evaluate((el) => el.getAnimations({ subtree: true }).length), n).toBe(0);
  }
});

test("enquiries shows the resting value", async ({ page }) => {
  const card = page.locator('[data-testid="card-enquiries"]');
  const value = mock(0)[5]!;
  await expect(card.locator(".action-card__value")).toHaveText(value);
  await expect(card.locator(".action-card__value")).toHaveCSS("opacity", "1");
  await expect(card.locator(".action-card__from")).toHaveCSS("opacity", "0");
  await expect(card).toContainText(mock(0)[6]!);
});

test("order shows its last step as final", async ({ page }) => {
  const card = page.locator('[data-testid="card-order"]');
  const last = mock(1)[7]!;
  await expect(card.locator(".action-card__step.is-last .action-card__step-label")).toHaveText(
    last,
  );
  await expect(card.locator(".action-card__step-label").last()).toHaveCSS("opacity", "1");
  for (const bar of await card.locator(".action-card__bar").all())
    await expect(bar).toHaveCSS("transform", "none");
});

test("chat shows the full conversation and sign-off", async ({ page }) => {
  const card = page.locator('[data-testid="card-chat"]');
  for (const t of [mock(2)[3]!, mock(2)[4]!, mock(2)[5]!, mock(2)[6]!])
    await expect(card).toContainText(t);
  for (const sel of [
    ".action-card__bubble--me",
    ".action-card__bubble--them",
    ".action-card__signoff",
  ])
    await expect(card.locator(sel)).toHaveCSS("opacity", "1");
});

test("handbook shows answer, source and privacy", async ({ page }) => {
  const card = page.locator('[data-testid="card-handbook"]');
  for (const t of [mock(3)[3]!, mock(3)[4]!, mock(3)[5]!, mock(3)[6]!])
    await expect(card).toContainText(t);
  await expect(card.locator(".action-card__answer")).toHaveCSS("opacity", "1");
  await expect(card.locator(".action-card__source")).toHaveCSS("opacity", "1");
});
