import { describe, expect, it } from "vitest";
import { revealClassesFor } from "../../src/components/StopScene/reveal-config";

const SCENES = ["enquiries", "order", "chat", "handbook"] as const;

describe("revealClassesFor", () => {
  for (const scene of SCENES) {
    it(`${scene} gets the art and text reveal classes`, () => {
      const { art, text } = revealClassesFor(scene);
      expect(art).toContain("reveal--art");
      expect(text).toContain("reveal--text");
      expect(art).toContain("reveal");
      expect(text).toContain("reveal");
    });
  }
  it("board names map to the same classes as card names", () => {
    expect(revealClassesFor("website")).toEqual(revealClassesFor("enquiries"));
    expect(revealClassesFor("app")).toEqual(revealClassesFor("order"));
    expect(revealClassesFor("agent")).toEqual(revealClassesFor("chat"));
    expect(revealClassesFor("llm")).toEqual(revealClassesFor("handbook"));
  });
});
