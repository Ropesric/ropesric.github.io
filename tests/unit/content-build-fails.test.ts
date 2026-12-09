// E2-S01: a missing or empty required field must fail the build with a message naming the field.
// Astro prints the zod issue path inside InvalidContentEntryDataError; `pnpm build` was verified to fail
// that way by hand in E2-S01-T5. Copying src/content to a temp dir and building is too heavy, so this test
// asserts what Astro prints: the issue path and message from z.safeParse.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { homeSchema, siteSchema } from "../../src/content/schemas";

const load = (n: string) =>
  parse(readFileSync(resolve(__dirname, `../../src/content/${n}.yaml`), "utf8")) as Record<
    string,
    unknown
  >;

describe("schema errors name the offending field", () => {
  it("empty required field: path names the field, message says it must not be empty", () => {
    const d = { ...load("site"), tagline: "" };
    const r = siteSchema.safeParse(d);
    expect(r.success).toBe(false);
    if (r.success) return;
    const issue = r.error.issues.find((i) => i.path.join(".") === "tagline");
    expect(issue?.message).toMatch(/must not be empty/);
  });
  it("missing required field: path names the field", () => {
    const d = { ...load("home") } as Record<string, unknown>;
    delete d.lede;
    const r = homeSchema.safeParse(d);
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(r.error.issues.map((i) => i.path.join("."))).toContain("lede");
  });
  it("nested failure gives the full path", () => {
    const d = load("site") as { nav: { label: string; href: string }[] };
    const bad = { ...d, nav: [{ label: "", href: "/x" }] };
    const r = siteSchema.safeParse(bad);
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(r.error.issues.map((i) => i.path.join("."))).toContain("nav.0.label");
  });
  it("bad link message tells the editor how to fix it", () => {
    const d = load("site") as { nav: { label: string; href: string }[] };
    const r = siteSchema.safeParse({ ...d, nav: [{ label: "A", href: "https://example.com" }] });
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(r.error.issues.some((i) => /site path|mailto/.test(i.message))).toBe(true);
  });
});
