import { describe, expect, it } from "vitest";
import {
  PathConfigError,
  bezierAt,
  buildSegments,
  resolveConfig,
  samplePath,
} from "../../src/components/DriveRoad/path";

describe("segment builder", () => {
  const c = resolveConfig("desktop");
  const geo = buildSegments(c);

  it("has 4 stop segments, entry, hidden and parking run", () => {
    expect(geo.segments).toHaveLength(7);
    expect(geo.hiddenIndex).toBe(5);
  });

  it("d starts at the start, moves over the hidden run and omits the parking run", () => {
    expect(geo.d.startsWith("M560 0 C560 225 600 225 600 450")).toBe(true);
    expect(geo.d).toContain(" M40 4279");
    expect(geo.d.match(/ M/g)).toHaveLength(1);
    expect(geo.d.match(/ C/g)).toHaveLength(5);
  });

  it("bezier hits its end points", () => {
    const sg = geo.segments[0]!;
    expect(bezierAt(sg, 0)).toEqual([560, 0]);
    expect(bezierAt(sg, 1)).toEqual([600, 450]);
  });

  it("samples 200 per segment plus the park point, deterministically", () => {
    const a = samplePath(c, geo);
    const b = samplePath(c, buildSegments(c));
    expect(a.points).toHaveLength(7 * 200 + 1);
    expect(a.points).toEqual(b.points);
    expect(a.points[a.parkIndex]).toEqual([300, 4279]);
    expect(a.hiddenStart).toBe(5 * 200);
    expect(a.parkRunStart).toBe(6 * 200);
  });

  it("rejects bad anchors with a typed error", () => {
    expect(() => resolveConfig("desktop", { stops: [] })).toThrow(PathConfigError);
    expect(() => resolveConfig("desktop", { park: [300, -5] })).toThrow(PathConfigError);
  });
});
