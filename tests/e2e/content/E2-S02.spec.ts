// E2-S02: billboard notes on /why ship as visibly marked placeholders (never an unmarked fake quote).
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { test, expect } from "../fixtures";

type Note = { photoAlt: string; quote: string; name: string; role: string; placeholder: boolean };
const why = parse(readFileSync(resolve(process.cwd(), "src/content/why.yaml"), "utf8")) as {
  notes: Note[];
};
const BRACKET = /\[[^\]]+\]/;
const placeholders = why.notes.filter((n) => n.placeholder);

test("/why shows a [placeholder] marker on every rendered note", async ({ page }) => {
  await page.goto("/why");
  const body = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  const rendered = why.notes.filter((n) => body.includes(n.quote.replace(/\s+/g, " ")));
  test.skip(rendered.length === 0, "billboard notes not built yet (bill-board is E4-S05)");
  for (const n of rendered.filter((x) => x.placeholder)) {
    const card = page.locator("*", { hasText: n.quote }).last();
    await expect(card).toContainText(BRACKET);
  }
});

test("built /why has no placeholder note text without a [bracket] marker", async () => {
  const file = resolve(process.cwd(), "dist/why/index.html");
  test.skip(!existsSync(file), "dist not built yet (run pnpm build first)");
  const html = readFileSync(file, "utf8")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
  expect(placeholders.length).toBeGreaterThan(0);
  for (const n of placeholders) {
    if (!html.includes(n.quote.replace(/\s+/g, " "))) continue; // not rendered yet
    expect(html, `name marker for "${n.role}"`).toContain(n.name);
    expect(n.name).toMatch(BRACKET);
  }
});
