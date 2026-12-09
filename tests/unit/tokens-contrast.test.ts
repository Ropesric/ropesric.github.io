import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(__dirname, "../../src/styles/tokens.css"), "utf8");

function block(selector: string): Record<string, string> {
  const start = css.indexOf(selector + " {");
  if (start < 0) throw new Error(`Missing block ${selector}`);
  const end = css.indexOf("}", start);
  const body = css.slice(css.indexOf("{", start) + 1, end);
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) out[m[1]] = m[2].trim();
  return out;
}

const day = block(":root");
const nightOverrides = block('[data-theme="night"]');
const night = { ...day, ...nightOverrides };

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function rgb(hex: string): [number, number, number] {
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function colour(theme: Record<string, string>, name: string): string {
  const v = theme[name];
  expect(v, `${name} must be defined`).toBeDefined();
  expect(v, `${name} must be a hex colour`).toMatch(HEX);
  return v;
}

const themes = { day, night } as const;
const bgs = ["--sky-1", "--sky-2", "--sky-3"];

for (const [themeName, theme] of Object.entries(themes)) {
  describe(`${themeName} contrast`, () => {
    for (const fg of ["--ink", "--muted"]) {
      for (const bg of bgs) {
        it(`${themeName}: ${fg} on ${bg} >= 4.5`, () => {
          expect(contrast(colour(theme, fg), colour(theme, bg))).toBeGreaterThanOrEqual(4.5);
        });
      }
    }
    // Day --accent-2 (#E17089, Set 2 board) is decorative only on sky: never text or icons there
    // (decided 2026-12-09). Night uses it for large text/icons, so it must reach 3:1.
    for (const bg of themeName === "night" ? bgs : []) {
      it(`${themeName}: --accent-2 on ${bg} >= 3`, () => {
        expect(contrast(colour(theme, "--accent-2"), colour(theme, bg))).toBeGreaterThanOrEqual(3);
      });
    }
    it(`${themeName}: --on-accent on --accent >= 4.5`, () => {
      expect(
        contrast(colour(theme, "--on-accent"), colour(theme, "--accent")),
      ).toBeGreaterThanOrEqual(4.5);
    });
  });
}

describe("token coverage", () => {
  it("every night token is also defined in :root", () => {
    const missing = Object.keys(nightOverrides).filter((k) => !(k in day));
    expect(missing).toEqual([]);
  });
  it("day defines all tokens used by contrast pairs", () => {
    for (const n of ["--ink", "--muted", "--accent", "--accent-2", "--on-accent", ...bgs]) {
      expect(day[n], n).toBeDefined();
    }
  });
});
