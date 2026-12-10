import { describe, expect, it } from "vitest";
import { bandForWidth, buildPath } from "../../src/components/DriveRoad/path";
import type { PathBand } from "../../src/components/DriveRoad/path";

describe("band picker", () => {
  it.each([
    [320, "phone"],
    [599, "phone"],
    [600, "tablet"],
    [1023, "tablet"],
    [1024, "desktop"],
    [1679, "desktop"],
    [1680, "desktop"],
    [1920, "desktop"],
    [Number.NaN, "phone"],
  ] as const)("width %s maps to %s", (w, band) => {
    expect(bandForWidth(w)).toBe(band);
  });
});

describe("buildPath", () => {
  it.each(["phone", "tablet", "desktop"] as PathBand[])(
    "%s: 4 stops in order and a parking spot",
    (band) => {
      const p = buildPath(band);
      expect(p.config.stops).toHaveLength(4);
      expect(p.parking).toEqual(p.config.park);
      expect(p.d.startsWith(`M${p.config.start[0]} 0 C`)).toBe(true);
    },
  );

  it("uses measured anchors when given, defaults otherwise", () => {
    const base = buildPath("desktop");
    const measured = buildPath("desktop", { park: [320, 4400], ent: [520, 3600] });
    expect(measured.parking).toEqual([320, 4400]);
    expect(measured.d).not.toBe(base.d);
    expect(buildPath("desktop")).toEqual(base);
  });

  it("visible samples stay on the Bezier road (no segment jumps)", () => {
    const { samples } = buildPath("desktop");
    for (let i = 1; i < samples.points.length - 1; i += 1) {
      if (samples.segmentIds[i] !== samples.segmentIds[i - 1]) continue;
      const a = samples.points[i - 1]!;
      const b = samples.points[i]!;
      expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeLessThan(15);
    }
  });
});
