// E1-S05: source guards for the four base components. Rendering is proven in the e2e gallery spec
// (plain Vitest cannot import .astro files without the Astro Vite plugin, so the container API is not used here).
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../..");
const NAMES = ["GlassCard", "GlassButton", "Pill", "HandNote"] as const;
const dir = (n: string) => join(root, "src/components", n);
const files = (n: string, ext: string) =>
  readdirSync(dir(n))
    .filter((f) => f.endsWith(ext))
    .map((f) => ({ f, src: readFileSync(join(dir(n), f), "utf8") }));

/** Markup = everything after the closing frontmatter fence, minus comments, with no tags/expressions. */
function visibleText(astro: string): string[] {
  const parts = astro.split(/^---\s*$/m);
  const markup = (parts.length >= 3 ? parts.slice(2).join("---") : astro)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<script[\s\S]*?<\/script>/g, "");
  // Remove tags (attributes may contain > inside braces, so strip braces first) and {expressions}.
  const noExpr = markup.replace(/\{[^{}]*\}/g, "{}").replace(/\{[^{}]*\}/g, "{}");
  const noTags = noExpr.replace(/<[^>]*>/g, "\n").replace(/\{\}/g, "\n");
  return (
    noTags
      .split("\n")
      .map((s) => s.trim())
      // Drop leftover JS expression syntax (ternaries, braces, parens) from multi-line `{ cond ? (...) : (...) }`.
      .filter((s) => !/^[\w.\s]*[?:]\s*\(?$|^[()}:\s]+$/.test(s) && !/^\)\s*:\s*\($/.test(s))
      .filter((s) => /[A-Za-z]{2,}/.test(s))
  );
}

describe("base components: no English text literals in markup", () => {
  for (const n of NAMES) {
    it(`${n}.astro markup has text only via slots/props`, () => {
      for (const { src } of files(n, ".astro")) expect(visibleText(src)).toEqual([]);
    });
  }
  it("the guard itself catches a literal", () => {
    expect(visibleText("---\nconst a=1;\n---\n<button>Click me</button>")).toEqual(["Click me"]);
    expect(visibleText("---\n---\n<button><slot /></button>")).toEqual([]);
  });
});

describe("base components: CSS uses tokens only", () => {
  const RAW = /#[0-9a-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color-mix)\(/i;
  for (const n of NAMES) {
    it(`${n} css has no raw colours`, () => {
      const list = files(n, ".css");
      expect(list.length).toBeGreaterThan(0);
      for (const { f, src } of list) {
        const clean = src.replace(/\/\*[\s\S]*?\*\//g, "");
        expect(RAW.test(clean), `${f} contains a raw colour`).toBe(false);
      }
    });
  }
});

describe("GlassButton source", () => {
  const src = files("GlassButton", ".astro")[0].src;
  it("renders <a> when href is set and <button type=button> otherwise", () => {
    expect(src).toMatch(/href\s*\?/);
    expect(src).toMatch(/<a\b[^>]*href=\{href\}/);
    expect(src).toMatch(/<button\b[^>]*type="button"/);
  });
  it("never renders a submit button or a form", () => {
    expect(src).not.toMatch(/type="submit"|<form\b/);
  });
});
