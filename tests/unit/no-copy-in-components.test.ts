// E2-S01: copy lives in YAML. Component markup may hold no English sentences outside {expressions},
// and aria/alt/title text must come from props, not literals.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../../src/components");

function astroFiles(d: string): string[] {
  return readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? astroFiles(p) : p.endsWith(".astro") ? [p] : [];
  });
}

function markupOf(src: string): string {
  const parts = src.split(/^---\s*$/m);
  return (parts.length >= 3 ? parts.slice(2).join("---") : src)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<svg[\s\S]*?<\/svg>/g, ""); // icons: no copy
}

/** Text nodes of 3+ words outside {expressions}. */
export function sentences(src: string): string[] {
  const m = markupOf(src)
    .replace(/\{[^{}]*\}/g, "{}")
    .replace(/\{[^{}]*\}/g, "{}");
  return m
    .replace(/<[^>]*>/g, "\n")
    .replace(/\{\}/g, "\n")
    .split("\n")
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).filter((w) => /[A-Za-z]{2,}/.test(w)).length >= 3);
}

/** aria-label / alt / title attributes given as a plain string literal. */
export function literalA11y(src: string): string[] {
  return [...markupOf(src).matchAll(/\b(aria-label|aria-description|alt|title)="([^"]+)"/g)].map(
    (m) => `${m[1]}="${m[2]}"`,
  );
}

const files = astroFiles(root);

describe("no English copy in components", () => {
  it("finds components to check", () => expect(files.length).toBeGreaterThan(0));
  for (const f of files) {
    const name = f.slice(root.length + 1);
    it(`${name}: no sentence literals`, () => {
      expect(sentences(readFileSync(f, "utf8"))).toEqual([]);
    });
    it(`${name}: aria and alt text come from props`, () => {
      expect(literalA11y(readFileSync(f, "utf8"))).toEqual([]);
    });
  }
  it("the guards catch literals", () => {
    expect(sentences("---\n---\n<p>This is a sentence</p>")).toEqual(["This is a sentence"]);
    expect(sentences("---\n---\n<p>{copy}</p><slot />")).toEqual([]);
    expect(literalA11y('---\n---\n<button aria-label="Switch to night">x</button>')).toEqual([
      'aria-label="Switch to night"',
    ]);
    expect(literalA11y("---\n---\n<button aria-label={label}>x</button>")).toEqual([]);
  });
});
