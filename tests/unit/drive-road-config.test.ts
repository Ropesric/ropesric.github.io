import { describe, expect, it } from "vitest";
import { DESKTOP, PATH_CONFIGS, PHONE, TABLET } from "../../src/components/DriveRoad/path";

describe("path configs", () => {
  it("desktop matches home_car.py DESKTOP", () => {
    expect(DESKTOP.start).toEqual([560, 0]);
    expect(DESKTOP.stops).toEqual([
      [600, 450],
      [520, 1350],
      [600, 2250],
      [520, 3150],
    ]);
    expect(DESKTOP.park).toEqual([300, 4279]);
    expect(DESKTOP.ent).toEqual([520, 3480]);
    expect(DESKTOP.ex).toBe(40);
  });

  it.each(["phone", "tablet", "desktop"] as const)("%s has 4 stops, increasing y", (band) => {
    const c = PATH_CONFIGS[band];
    expect(c.stops).toHaveLength(4);
    const ys = c.stops.map((s) => s[1]);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    expect(c.ent[1]).toBeGreaterThan(ys[3] ?? 0);
    expect(c.park[1]).toBeGreaterThan(c.ent[1]);
  });

  it("tablet and phone follow resp_home.py arguments", () => {
    expect(TABLET.stops[0]).toEqual([404, 450]);
    expect(TABLET.stops[1]).toEqual([356, 1350]);
    expect(PHONE.stops[0]).toEqual([55, 450]);
    expect(PHONE.ent).toEqual([45, 3700]);
    expect(PHONE.xOut).toBe(52);
  });
});
