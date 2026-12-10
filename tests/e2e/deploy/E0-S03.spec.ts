import { test, expect } from "@playwright/test";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

test("wrangler.jsonc serves ./dist with a 404 page", () => {
  const cfg = readFileSync(join(root, "wrangler.jsonc"), "utf8");
  expect(cfg).toMatch(/"directory":\s*"\.\/dist"/);
  expect(cfg).toMatch(/"not_found_handling":\s*"404-page"/);
  expect(cfg).toMatch(/"compatibility_date":\s*"\d{4}-\d{2}-\d{2}"/);
});

test("build emits dist/404.html and _headers", () => {
  expect(existsSync(join(root, "dist", "404.html"))).toBe(true);
  expect(existsSync(join(root, "dist", "_headers"))).toBe(true);
});

test("_headers has the baseline security headers", () => {
  const h = readFileSync(join(root, "public", "_headers"), "utf8");
  for (const name of [
    "Content-Security-Policy",
    "Strict-Transport-Security",
    "X-Content-Type-Options: nosniff",
    "Referrer-Policy",
    "Permissions-Policy",
  ]) {
    expect(h).toContain(name);
  }
  expect(h).toContain("frame-ancestors 'none'");
  expect(h).not.toContain("browsing-topics");
});

test("404 page has a title, h1 and a link home", async ({ page }) => {
  await page.goto("/404");
  expect((await page.title()).trim().length).toBeGreaterThan(0);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator('main a[href="/"]')).toHaveCount(1);
});

test("wrangler deploy --dry-run succeeds against the built dist", () => {
  // Runs after `pnpm build` (verify-gate and the CI e2e job build first); a missing dist fails here.
  expect(existsSync(join(root, "dist", "index.html"))).toBe(true);
  const out = execSync("pnpm exec wrangler deploy --dry-run", {
    cwd: root,
    encoding: "utf8",
    timeout: 120_000,
  });
  expect(out).toContain("--dry-run: exiting now");
});
