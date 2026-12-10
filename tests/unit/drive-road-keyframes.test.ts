import { describe, expect, it } from "vitest";
import {
  buildKeyframes,
  buildSegments,
  resolveConfig,
  samplePath,
} from "../../src/components/DriveRoad/path";
import type { PathBand } from "../../src/components/DriveRoad/path";

function kf(band: PathBand) {
  const c = resolveConfig(band);
  return { c, k: buildKeyframes(c, samplePath(c, buildSegments(c))) };
}

describe("keyframe generator", () => {
  it.each(["phone", "tablet", "desktop"] as const)(
    "%s percents start 0, end 100, increase",
    (band) => {
      const { k } = kf(band);
      for (const list of [k.car, k.side]) {
        const p = list.map((f) => f.percent);
        expect(p[0]).toBe(0);
        expect(p[p.length - 1]).toBe(100);
        for (let i = 1; i < p.length; i += 1) expect(p[i]).toBeGreaterThan(p[i - 1] as number);
      }
    },
  );

  it("is deterministic", () => {
    expect(kf("desktop").k).toEqual(kf("desktop").k);
  });

  it("ends parked with the car at the park point", () => {
    const { c, k } = kf("desktop");
    const last = k.car[k.car.length - 1]!;
    expect([last.x, last.y]).toEqual([c.park[0], c.park[1]]);
    expect(k.rideLength).toBe(c.park[1] - 180);
  });

  it("the underground part is opacity 0", () => {
    const { c, k } = kf("desktop");
    const under = k.car.filter((f) => f.y > c.ent[1] + 8);
    expect(under.length).toBeGreaterThan(0);
    expect(under.every((f) => f.opacity === 0)).toBe(true);
  });
});
