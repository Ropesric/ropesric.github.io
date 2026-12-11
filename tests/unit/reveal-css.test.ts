// E4-S03-T1: the reveal rule is progressive enhancement, opacity and transform only.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/styles/reveal.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = readFileSync("src/styles/tokens.css", "utf8");

/** Returns the body of the first block whose header starts with `header`. */
function block(source: string, header: string): string {
  const start = source.indexOf(header);
  expect(start).toBeGreaterThanOrEqual(0);
  let depth = 0;
  for (let i = source.indexOf("{", start); i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}" && --depth === 0) return source.slice(source.indexOf("{", start) + 1, i);
  }
  throw new Error(`unclosed block ${header}`);
}

describe("reveal.css", () => {
  const outside = css.replace(/@supports[^{]*\{[\s\S]*\}\s*$/, "");

  it("applies animation only inside @supports and no-preference", () => {
    const supports = block(css, "@supports (animation-timeline: view())");
    const motion = block(supports, "@media (prefers-reduced-motion: no-preference)");
    expect(motion).toContain("animation-timeline: view()");
    expect(outside).not.toMatch(/animation/);
    expect(supports.replace(motion, "")).not.toMatch(/animation/);
  });

  it("is fully visible by default", () => {
    const base = block(outside, ".reveal");
    expect(base).toMatch(/opacity:\s*1/);
    expect(base).toMatch(/transform:\s*none/);
  });

  it("keyframes use opacity and transform only", () => {
    const kf = block(css, "@keyframes reveal-in");
    const props = [...kf.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]);
    expect(new Set(props)).toEqual(new Set(["opacity", "transform"]));
  });

  it("duration token is under 400ms", () => {
    const m = tokens.match(/--reveal-duration:\s*(\d+)ms/);
    expect(m).not.toBeNull();
    expect(Number(m?.[1])).toBeLessThan(400);
  });
});
