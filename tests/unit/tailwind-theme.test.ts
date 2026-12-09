// E1-S02 AC2: every @theme entry is a var(--…) reference to tokens.css; no raw colours or duplicated values.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (f: string) => readFileSync(resolve(__dirname, "../../src/styles", f), "utf8");
const tw = read("tailwind.css").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = read("tokens.css");

const defined = new Set([...tokens.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1]));
const LITERAL = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;

// Collect every declaration inside every @theme block (the blocks are flat, no nesting).
const entries: [string, string][] = [];
for (const b of tw.matchAll(/@theme[^{]*\{([^}]*)\}/g))
  for (const d of b[1].matchAll(/(--[\w*-]+)\s*:\s*([^;]+);/g)) entries.push([d[1], d[2].trim()]);

describe("tailwind.css @theme maps to tokens", () => {
  it("has at least one @theme block with colour, radius and shadow entries", () => {
    expect(entries.length).toBeGreaterThan(10);
    for (const p of ["--color-", "--radius-", "--shadow-"])
      expect(
        entries.some(([k]) => k.startsWith(p) && !k.endsWith("*")),
        p,
      ).toBe(true);
  });

  it("every entry is exactly a var(--…) reference (namespace resets excepted)", () => {
    for (const [k, v] of entries) {
      if (k.endsWith("-*")) {
        expect(v, `${k} reset`).toBe("initial");
        continue;
      }
      expect(v, k).toMatch(/^var\(--[a-z0-9-]+\)$/i);
    }
  });

  it("every referenced variable is defined in tokens.css", () => {
    for (const [k, v] of entries) {
      const ref = v.match(/^var\((--[a-z0-9-]+)\)$/i)?.[1];
      if (ref) expect(defined.has(ref), `${k} -> ${ref}`).toBe(true);
    }
  });

  it("has no hex, rgb, hsl or oklch literals anywhere in tailwind.css", () => {
    expect(tw).not.toMatch(LITERAL);
  });

  it("does not repeat any colour token value from tokens.css", () => {
    const values = [...tokens.matchAll(/--[a-z0-9-]+\s*:\s*([^;]+);/gi)]
      .map((m) =>
        m[1]
          .replace(/\/\*.*?\*\//g, "")
          .trim()
          .toLowerCase(),
      )
      .filter((v) => LITERAL.test(v));
    expect(values.length).toBeGreaterThan(5);
    const lower = tw.toLowerCase();
    for (const v of new Set(values)) expect(lower.includes(v), v).toBe(false);
  });

  it("maps each colour var once (no two utilities point at one token twice by accident)", () => {
    const colourRefs = entries
      .filter(([k]) => k.startsWith("--color-") && !k.endsWith("*"))
      .map(([, v]) => v);
    expect(new Set(colourRefs).size).toBe(colourRefs.length);
  });
});
