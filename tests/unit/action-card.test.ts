// E3-S02-T3/T4: source guards for ActionCard (rendering is proven in the e2e gallery specs).
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const dir = resolve(__dirname, "../../src/components/ActionCard");
const read = (f: string) => readFileSync(join(dir, f), "utf8");

describe("ActionCard", () => {
  const astro = read("ActionCard.astro");
  const css = read("action-card.css");

  it("supports the four variants", () => {
    for (const v of ["enquiries", "order", "chat", "handbook"]) expect(astro).toContain(`"${v}"`);
  });
  it("is built on GlassCard and is not focusable", () => {
    expect(astro).toContain("GlassCard");
    expect(astro).not.toMatch(/tabindex|<button|<a\s|<input/i);
  });
  it("takes the sample label as a required prop", () => {
    expect(astro).toMatch(/sample: string;/);
  });
  it("uses tokens only: no hex or rgb colours", () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
  it("is full width on phone", () => {
    expect(css).toMatch(/max-width: 599px[\s\S]*max-width: none/);
  });
});

describe("ActionCard loop", () => {
  const css = read("action-card.css");
  const ts = read("action-card.ts");
  it("is paused until the element marks the card as playing", () => {
    expect(css).toMatch(/animation-play-state: paused/);
    expect(css).toMatch(/action-card\[data-playing\][^{]*\{\s*animation-play-state: running/);
  });
  it("turns every animation off for reduced motion", () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce\)[\s\S]*animation: none/);
  });
  it("observes visibility without inline script", () => {
    expect(ts).toContain("IntersectionObserver");
    expect(ts).toContain("data-playing");
    expect(read("ActionCard.astro")).toMatch(
      /<script>\s*import "\.\/action-card\.ts";\s*<\/script>/,
    );
  });
});
