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
