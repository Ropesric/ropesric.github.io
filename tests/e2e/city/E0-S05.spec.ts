import { test, expect } from "@playwright/test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

test("city code lives under src/city", () => {
  for (const p of ["main.ts", "core", "scenes", "world", "ui"]) {
    expect(existsSync(join(root, "src", "city", p))).toBe(true);
  }
  for (const old of ["main.ts", "core", "scenes", "world"]) {
    expect(existsSync(join(root, "src", old))).toBe(false);
  }
});

test("tsconfig typechecks src/city", () => {
  const ts = readFileSync(join(root, "tsconfig.json"), "utf8");
  expect(ts).toContain('"src/**/*.ts"');
});

test("marketing pages never load three.js", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  for (const route of ["/", "/services", "/how-we-work", "/why"]) {
    await page.goto(route);
  }
  expect(requests.filter((u) => /three|rapier/i.test(u))).toEqual([]);
  const assets = existsSync(join(root, "dist", "_astro"))
    ? readdirSync(join(root, "dist", "_astro"))
    : [];
  expect(assets.filter((f) => /three|rapier/i.test(f))).toEqual([]);
});
