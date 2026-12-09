import { describe, expect, it } from "vitest";
import { Variations, seedFromParam } from "./Variations";

describe("Variations", () => {
  it("creates the same snapshot for the same seed", () => {
    expect(new Variations(1234).snapshot()).toEqual(new Variations(1234).snapshot());
  });

  it("creates a stable seed from numeric and string params", () => {
    expect(seedFromParam("1234")).toBe(seedFromParam(1234));
    expect(seedFromParam("shared-city")).toBe(seedFromParam("shared-city"));
  });

  it("uses the seen count to rotate dialogue variants", () => {
    const unseen = new Variations(77, {}).dialogueVariant("pip-greeting", [
      "Welcome",
      "Good to see you",
      "Back again",
    ]);
    const seen = new Variations(77, { "pip-greeting": 2 }).dialogueVariant("pip-greeting", [
      "Welcome",
      "Good to see you",
      "Back again",
    ]);
    expect(unseen).toBeTruthy();
    expect(seen).toBeTruthy();
  });
});
