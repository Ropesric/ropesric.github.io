import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bandForWidth, bezierAt, buildPath } from "../../src/components/DriveRoad/path";
import type { PathBand, Point } from "../../src/components/DriveRoad/path";

/**
 * Golden fixture: tests/unit/fixtures/drive-road-desktop.json, produced by
 * tests/unit/fixtures/make-drive-road-desktop.py running design/generators/carlib.py.
 * Tablet and phone park/exit values come from first-pass build() values
 * (measure.py is not in the repo); real values arrive as E4-S02 measured anchors.
 */
interface Golden {
  d: string;
  car: { percent: number; x: number; y: number; rotation: number; opacity: number }[];
  side: { percent: number; x: number; opacity: number }[];
}
const golden = JSON.parse(
  readFileSync(new URL("./fixtures/drive-road-desktop.json", import.meta.url), "utf8"),
) as Golden;

const BANDS: PathBand[] = ["phone", "tablet", "desktop"];
const nums = (s: string): number[] => (s.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
const cmds = (s: string): string => s.replace(/[^MCLZ]/g, "");

describe("desktop golden fixture (carlib.py)", () => {
  const built = buildPath("desktop");

  it("road d matches the prototype numerically", () => {
    expect(cmds(built.d)).toBe(cmds(golden.d));
    const a = nums(built.d);
    const b = nums(golden.d);
    expect(a.length).toBe(b.length);
    a.forEach((v, i) => expect(Math.abs(v - (b[i] as number))).toBeLessThanOrEqual(0.05));
  });

  it("top-view keyframes match the prototype", () => {
    const k = built.keyframes.car;
    expect(k.length).toBe(golden.car.length);
    k.forEach((f, i) => {
      const g = golden.car[i]!;
      expect(Math.abs(f.percent - g.percent)).toBeLessThanOrEqual(0.001);
      expect(Math.abs(f.x - g.x)).toBeLessThanOrEqual(0.05);
      expect(Math.abs(f.y - g.y)).toBeLessThanOrEqual(0.05);
      expect(Math.abs(f.rotation - g.rotation)).toBeLessThanOrEqual(0.05);
      expect(f.opacity).toBe(g.opacity);
    });
  });

  it("side-view keyframes match the prototype", () => {
    const k = built.keyframes.side;
    expect(k.length).toBe(golden.side.length);
    k.forEach((f, i) => {
      const g = golden.side[i]!;
      expect(Math.abs(f.percent - g.percent)).toBeLessThanOrEqual(0.001);
      // Side x is printed to 1 dp; the prototype and JS round exact .x5 ties differently (0.1 apart).
      expect(Math.abs(f.x - g.x)).toBeLessThanOrEqual(0.1 + 1e-9);
      expect(f.opacity).toBe(g.opacity);
    });
  });
});

/** Dense centreline polyline over every road segment. */
function centreline(b: ReturnType<typeof buildPath>): Point[] {
  const out: Point[] = [];
  for (const sg of b.segments) for (let i = 0; i <= 400; i += 1) out.push(bezierAt(sg, i / 400));
  return out;
}
function distToPolyline(p: Point, line: Point[]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i += 1) {
    const a = line[i - 1] as Point;
    const c = line[i] as Point;
    const dx = c[0] - a[0];
    const dy = c[1] - a[1];
    const len2 = dx * dx + dy * dy;
    const t =
      len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
    best = Math.min(best, Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)));
  }
  return best;
}

const MEASURED = {
  stops: [
    [612, 462],
    [508, 1337],
    [611, 2263],
    [507, 3142],
  ] as Point[],
  ent: [510, 3500] as Point,
  park: [310, 4300] as Point,
};

describe("car stays on the road centreline (<= 1.5px)", () => {
  const cases: [string, ReturnType<typeof buildPath>][] = [
    ...BANDS.map((b) => [b, buildPath(b)] as [string, ReturnType<typeof buildPath>]),
    ["desktop measured anchors", buildPath("desktop", MEASURED)],
  ];
  it.each(cases)("%s", (_name, b) => {
    const line = centreline(b);
    // 400 dense samples along every segment (covers the visible and the parking run).
    for (const sg of b.segments) {
      for (let i = 0; i <= 400; i += 1) {
        expect(distToPolyline(bezierAt(sg, i / 400), line)).toBeLessThanOrEqual(1.5);
      }
    }
    // Every visible keyframe position, top view. The opacity-0 frame at the portal
    // (entry + 40px) is a deliberate hidden hop, not on the road, and is never shown.
    for (const f of b.keyframes.car.filter((q) => q.opacity === 1)) {
      expect(distToPolyline([f.x, f.y], line)).toBeLessThanOrEqual(1.5);
    }
    // Interpolated positions between consecutive visible keyframes.
    const k = b.keyframes.car;
    for (let i = 1; i < k.length; i += 1) {
      const a = k[i - 1]!;
      const c = k[i]!;
      if (a.opacity === 0 || c.opacity === 0) continue;
      for (let n = 0; n <= 20; n += 1) {
        const t = n / 20;
        const p: Point = [a.x + (c.x - a.x) * t, a.y + (c.y - a.y) * t];
        expect(distToPolyline(p, line)).toBeLessThanOrEqual(1.5);
      }
    }
  });
});

describe("tunnel (hidden segment)", () => {
  it.each(BANDS)("%s: no visible frame between tunnel entry and exit", (band) => {
    const b = buildPath(band);
    const k = b.keyframes.car;
    const ent = b.config.ent;
    const lastVisible = k.map((f) => f.opacity).lastIndexOf(1);
    const last = k[lastVisible]!;
    // The last visible frame is at the tunnel mouth; every later frame is invisible.
    expect(Math.hypot(last.x - ent[0], last.y - ent[1])).toBeLessThan(8);
    expect(lastVisible).toBeLessThan(k.length - 1);
    for (const f of k.slice(lastVisible + 1)) expect(f.opacity).toBe(0);
    // No visible frame lies below the entry (entry to exit is underground).
    for (const f of k) if (f.opacity === 1) expect(f.y).toBeLessThanOrEqual(ent[1] + 8);
    // Hidden segment samples lie below the entry and start at the portal.
    const hs = b.samples.points[b.samples.hiddenStart] as Point;
    expect(hs).toEqual([...ent]);
  });
});

describe("parking", () => {
  it.each(BANDS)("%s: last keyframe is inside the bay", (band) => {
    const b = buildPath(band);
    const last = b.keyframes.car[b.keyframes.car.length - 1]!;
    // Bay rectangle: 80px around the parking point (car body 28x46 rotated 90deg).
    expect(Math.abs(last.x - b.parking[0])).toBeLessThanOrEqual(40);
    expect(Math.abs(last.y - b.parking[1])).toBeLessThanOrEqual(40);
    expect(last.percent).toBe(100);
  });
});

describe("determinism and bands", () => {
  it.each(BANDS)("%s: same input twice is deep-equal", (band) => {
    expect(buildPath(band)).toEqual(buildPath(band));
    expect(buildPath(band, MEASURED)).toEqual(buildPath(band, MEASURED));
  });

  it.each([
    [0, "phone"],
    [599, "phone"],
    [600, "tablet"],
    [1023, "tablet"],
    [1024, "desktop"],
    [1679, "desktop"],
    [1680, "desktop"],
  ] as const)("bandForWidth(%i) is %s", (w, band) => {
    expect(bandForWidth(w)).toBe(band);
  });
});
