import { describe, expect, it } from "vitest";
import { Rng } from "./Rng";

describe("Rng", () => {
  it("produces the same sequence for the same seed", () => {
    const first = new Rng(1234);
    const second = new Rng(1234);
    expect(Array.from({ length: 8 }, () => first.next())).toEqual(
      Array.from({ length: 8 }, () => second.next()),
    );
  });

  it("creates integers inside the inclusive range", () => {
    const rng = new Rng(42);
    for (let index = 0; index < 100; index += 1) {
      const value = rng.int(-3, 7);
      expect(value).toBeGreaterThanOrEqual(-3);
      expect(value).toBeLessThanOrEqual(7);
    }
  });

  it("creates a stable seed from a string", () => {
    expect(Array.from({ length: 4 }, () => Rng.fromString("city").next())).toEqual(
      Array.from({ length: 4 }, () => Rng.fromString("city").next()),
    );
  });
});
