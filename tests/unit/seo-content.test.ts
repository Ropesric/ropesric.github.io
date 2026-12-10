// E3-S06-T2: every public page has a unique title, a 50-160 character description and an OG image path.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { siteSchema } from "../../src/content/schemas";

const raw = readFileSync(join(resolve(__dirname, "../../src/content"), "site.yaml"), "utf8");
const site = parse(raw) as {
  pages: Record<string, { title?: string; description?: string; ogImage?: string }>;
};
const PUBLIC = ["home", "services", "howWeWork", "why", "city"];
const entries = Object.entries(site.pages);

describe("page SEO content", () => {
  it("titles are non-empty and unique across all page entries", () => {
    const titles = entries.map(([, p]) => p.title ?? "");
    for (const t of titles) expect(t.trim().length).toBeGreaterThan(0);
    expect(new Set(titles).size).toBe(titles.length);
  });

  for (const key of PUBLIC) {
    it(`${key} has a 50-160 character description and an og image path`, () => {
      const p = site.pages[key];
      expect(p.description?.length ?? 0).toBeGreaterThanOrEqual(50);
      expect(p.description?.length ?? 0).toBeLessThanOrEqual(160);
      expect(p.ogImage).toMatch(/^\/og\/[a-z0-9-]+\.png$/);
    });
  }

  it("descriptions are unique and og images are unique", () => {
    const d = PUBLIC.map((k) => site.pages[k].description);
    const o = PUBLIC.map((k) => site.pages[k].ogImage);
    expect(new Set(d).size).toBe(d.length);
    expect(new Set(o).size).toBe(o.length);
  });

  it("schema rejects short, long and badly pathed values", () => {
    const base = parse(raw);
    const bad = (patch: Record<string, string>) => {
      const c = JSON.parse(JSON.stringify(base));
      Object.assign(c.pages.home, patch);
      return siteSchema.safeParse(c).success;
    };
    expect(bad({ description: "too short" })).toBe(false);
    expect(bad({ description: "x".repeat(161) })).toBe(false);
    expect(bad({ ogImage: "og/home.png" })).toBe(false);
    expect(bad({ ogImage: "//evil.example/home.png" })).toBe(false);
    expect(siteSchema.safeParse(base).success).toBe(true);
  });
});
