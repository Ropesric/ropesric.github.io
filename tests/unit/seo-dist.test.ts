// E3-S06-T5: checks the built dist/ output (run `pnpm build` first): one canonical, description and og:image per indexable page.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DIST = join(process.cwd(), "dist");
const INDEXABLE = ["", "services", "how-we-work", "why", "city"];
const EXCLUDED = ["privacy", "terms", "free-ai-checklist"];

const html = (p: string) => readFileSync(join(DIST, p, "index.html"), "utf8");
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
const attr = (s: string, re: RegExp) => re.exec(s)?.[1] ?? "";

describe("built SEO head", () => {
  for (const p of INDEXABLE) {
    it(`/${p} has exactly one canonical, description and og:image`, () => {
      const s = html(p);
      expect(count(s, /<link[^>]+rel="canonical"/g)).toBe(1);
      expect(count(s, /<meta[^>]+name="description"/g)).toBe(1);
      expect(count(s, /<meta[^>]+property="og:image"/g)).toBe(1);
      expect(count(s, /<title>/g)).toBe(1);
    });
  }

  it("descriptions are unique across built pages", () => {
    const d = INDEXABLE.map((p) =>
      attr(html(p), /<meta[^>]+name="description"[^>]+content="([^"]*)"/),
    );
    for (const x of d) expect(x.length).toBeGreaterThan(0);
    expect(new Set(d).size).toBe(d.length);
  });

  it("og images are 1200x630 PNG files", () => {
    const dir = join(DIST, "og");
    const files = readdirSync(dir).filter((f) => f.endsWith(".png"));
    expect(files.length).toBeGreaterThanOrEqual(INDEXABLE.length);
    for (const f of files) {
      const b = readFileSync(join(dir, f));
      expect(statSync(join(dir, f)).size).toBeGreaterThan(0);
      expect([...b.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      expect(b.readUInt32BE(16), `${f} width`).toBe(1200);
      expect(b.readUInt32BE(20), `${f} height`).toBe(630);
    }
  });

  it("sitemap excludes privacy, terms, free-ai-checklist, 404 and dev", () => {
    const s = readFileSync(join(DIST, "sitemap-0.xml"), "utf8");
    for (const x of [...EXCLUDED, "404", "/dev"]) expect(s).not.toContain(x);
  });
});
