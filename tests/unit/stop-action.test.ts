// E3-S02-T6: source guards for StopScene (SVG partials) and the no-copy rule for both components.
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../../src/components");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const SCENES = ["Enquiries", "Order", "Chat", "Handbook"].map((n) => `StopScene/${n}Scene.astro`);

describe("StopScene SVG partials", () => {
  it("has the four scene partials", () => {
    const files = readdirSync(join(root, "StopScene"));
    for (const s of SCENES) expect(files).toContain(s.split("/")[1]);
  });
  for (const f of SCENES) {
    describe(f, () => {
      const src = read(f);
      it('is aria-hidden="true" and focusable="false"', () => {
        expect(src).toMatch(/<svg[^>]*aria-hidden="true"/);
        expect(src).toMatch(/<svg[^>]*focusable="false"/);
      });
      it("has no hex or rgb colour literals", () => {
        expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
      });
      it("has no script", () => {
        expect(src).not.toMatch(/<script/i);
      });
    });
  }
});

describe("no English text literals in markup", () => {
  for (const f of ["StopScene/StopScene.astro", "ActionCard/ActionCard.astro"]) {
    it(f, () => {
      let markup = read(f)
        .replace(/^---[\s\S]*?---/, "")
        .replace(/<script[\s\S]*?<\/script>/g, "");
      // Collapse JS expressions (innermost first) so "=>" and "&&" are not read as tags or text.
      for (let prev = ""; prev !== markup;) {
        prev = markup;
        markup = markup.replace(/\{[^{}]*\}/g, "\u0000");
      }
      const texts = [...markup.matchAll(/>([^<>]+)</g)]
        .map((m) => m[1]!.replace(/[{}()=&;:|,.\s]/g, " ").trim())
        .filter((t) => /[A-Za-z]{2,}/.test(t));
      expect(texts).toEqual([]);
    });
  }
});
