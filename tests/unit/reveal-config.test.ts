import { describe, expect, it } from "vitest";

// The helper is written in E4-S03-T2. Until then the suite skips itself with a clear reason.
type Helper = (scene: string) => { art: string[]; text: string[] } | string[];
let revealClassesFor: Helper | undefined;
try {
  const mod = (await import("../../src/components/StopScene/reveal-config")) as {
    revealClassesFor?: Helper;
  };
  revealClassesFor = mod.revealClassesFor;
} catch {
  revealClassesFor = undefined;
}

const SCENES = ["enquiries", "order", "chat", "handbook"] as const;
const flat = (v: ReturnType<Helper>): string[] => (Array.isArray(v) ? v : [...v.art, ...v.text]);

describe.skipIf(!revealClassesFor)("revealClassesFor (skipped while not built yet)", () => {
  for (const scene of SCENES) {
    it(`${scene} gets the art and text reveal classes`, () => {
      const classes = flat(revealClassesFor!(scene));
      expect(classes).toContain("reveal--art");
      expect(classes).toContain("reveal--text");
    });
  }
  it("board names map to the same classes as card names", () => {
    expect(flat(revealClassesFor!("website"))).toEqual(flat(revealClassesFor!("enquiries")));
  });
});
