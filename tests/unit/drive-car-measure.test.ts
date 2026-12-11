import { describe, expect, it } from "vitest";
import { buildPath, PATH_CONFIGS } from "../../src/components/DriveRoad/path";
import {
  anchorsFromMeasure,
  directionFromScroll,
  minExit,
  scaleKeyframesX,
  SCROLL_JITTER_PX,
} from "../../src/components/DriveRoad/drive-car-measure";

const lane = (over = {}) => ({
  width: 1120,
  height: 4400,
  left: 160,
  stopCenters: [430, 1320, 2260, 3190],
  closingTop: 3620,
  ...over,
});

describe("anchorsFromMeasure", () => {
  it("uses the measured stop y values and keeps the design x wiggle", () => {
    const a = anchorsFromMeasure("desktop", lane());
    expect(a.stops?.map((s) => s[1])).toEqual([430, 1320, 2260, 3190]);
    expect(a.stops?.map((s) => s[0])).toEqual(PATH_CONFIGS.desktop.stops.map((s) => s[0]));
  });

  it("places the tunnel entry from the closing block and parking from the lane height", () => {
    const a = anchorsFromMeasure("desktop", lane());
    expect(a.ent).toEqual([520, 3620 - 120]);
    expect(a.park).toEqual([300, 4340]);
  });

  it("falls back to design stop y when the stop count is not four", () => {
    const a = anchorsFromMeasure("desktop", lane({ stopCenters: [10, 20] }));
    expect(a.stops?.map((s) => s[1])).toEqual(PATH_CONFIGS.desktop.stops.map((s) => s[1]));
  });

  it("builds a valid path from the measured anchors", () => {
    const built = buildPath("desktop", anchorsFromMeasure("desktop", lane()));
    expect(built.config.stops[0][1]).toBe(430);
    expect(built.keyframes.rideLength).toBe(4340 - 180);
  });

  it("keeps the side street inside the viewport on tablet and phone", () => {
    expect(anchorsFromMeasure("phone", lane({ width: 390, left: 0 })).ex).toBe(84);
    expect(anchorsFromMeasure("tablet", lane({ width: 760, left: 37 })).ex).toBe(56);
    // a 600px viewport centres a 760px lane at -80: the exit moves right again
    expect(anchorsFromMeasure("tablet", lane({ width: 760, left: -80 })).ex).toBeGreaterThan(56);
    expect(anchorsFromMeasure("desktop", lane()).ex).toBe(PATH_CONFIGS.desktop.ex);
  });
});

describe("minExit", () => {
  it("is the smallest exit x that leaves an 8px margin", () => {
    expect(minExit(1, 0)).toBe(118);
    expect(minExit(0.62, 0)).toBe(84);
    expect(minExit(1, 200)).toBe(-82);
  });
});

describe("scaleKeyframesX", () => {
  it("scales x only and returns the same object at 1", () => {
    const built = buildPath("phone");
    expect(scaleKeyframesX(built, 1)).toBe(built);
    const half = scaleKeyframesX(built, 0.5);
    expect(half.keyframes.car[3]?.x).toBeCloseTo((built.keyframes.car[3]?.x ?? 0) * 0.5, 0);
    expect(half.keyframes.car[3]?.y).toBe(built.keyframes.car[3]?.y);
  });
});

describe("directionFromScroll", () => {
  it("follows the sign of the delta and holds when still", () => {
    expect(directionFromScroll(100, 150, "up")).toBe("down");
    expect(directionFromScroll(150, 100, "down")).toBe("up");
    expect(directionFromScroll(100, 100, "up")).toBe("up");
  });

  it("ignores jitter under 2px and flips at 2px or more, both ways", () => {
    expect(directionFromScroll(100, 101, "up")).toBe("up");
    expect(directionFromScroll(100, 99, "down")).toBe("down");
    expect(directionFromScroll(100, 101.9, "up")).toBe("up");
    expect(directionFromScroll(100, 102, "up")).toBe("down");
    expect(directionFromScroll(100, 98, "down")).toBe("up");
    expect(SCROLL_JITTER_PX).toBe(2);
  });
});

import { rideScrollLength, sampleChannel } from "../../src/components/DriveRoad/drive-car-measure";

describe("sampleChannel and rideScrollLength", () => {
  const frames = [
    { percent: 0, x: 0 },
    { percent: 50, x: 100 },
    { percent: 100, x: 100 },
  ];
  it("interpolates and clamps", () => {
    expect(sampleChannel(frames, 25, "x")).toBe(50);
    expect(sampleChannel(frames, -5, "x")).toBe(0);
    expect(sampleChannel(frames, 120, "x")).toBe(100);
    expect(sampleChannel([], 10, "x" as never)).toBe(0);
  });
  it("scales the ride to the box height", () => {
    expect(rideScrollLength(3000, 4000, 4000)).toBe(3000);
    expect(rideScrollLength(3000, 0, 4000)).toBe(0);
  });
});
