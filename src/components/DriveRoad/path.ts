/**
 * Car path generator, ported from design/generators/carlib.py `apply`.
 * Pure logic: no DOM, no three.js, deterministic.
 *
 * Anchors: stops, tunnel entry, exit and parking are an INPUT. The page
 * measures them (E4-S02) and passes them to `buildPath(band, anchors)`; when
 * omitted, the generator-config defaults are used (desktop then reproduces the
 * prototype). The geometry rules below do not depend on where anchors come from.
 */
import { DESKTOP, PATH_CONFIGS } from "./path-config";
import type { PathBand, PathConfig, Point } from "./path-config";

export type { PathBand, PathConfig, Point };
export { PATH_CONFIGS, DESKTOP, TABLET, PHONE } from "./path-config";

/** Typed error for invalid anchors. */
export class PathConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PathConfigError";
  }
}

/** Measured or default anchors. Anything omitted falls back to the band config. */
export interface PathAnchors {
  start?: Point;
  stops?: readonly Point[];
  ent?: Point;
  ex?: number;
  park?: Point;
}

export type BezierSegment = readonly [Point, Point, Point, Point];

export interface PathSegments {
  segments: BezierSegment[];
  /** Index of the hidden (underground) segment, entry to exit. carlib `HID`. */
  hiddenIndex: number;
  /** SVG path `d`; the hidden segment is a move, the parking run draws nothing. */
  d: string;
}

export interface SampledPath {
  points: Point[];
  segmentIds: number[];
  /** Cumulative length along `points`. */
  lengths: number[];
  /** Index of the sample nearest the parking spot. carlib `ip`. */
  parkIndex: number;
  /** First sample of the hidden segment. carlib `i_h`. */
  hiddenStart: number;
  /** First sample of the parking run. carlib `i_s`. */
  parkRunStart: number;
}

const SAMPLES_PER_SEGMENT = 200;

export function validateConfig(c: PathConfig): void {
  if (c.stops.length !== 4) throw new PathConfigError("path needs exactly 4 stops");
  const all: Point[] = [c.start, ...c.stops, c.ent, c.park, [c.ex, c.park[1]]];
  for (const p of all) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1]) || p[0] < 0 || p[1] < 0) {
      throw new PathConfigError("anchor coordinates must be finite and non-negative");
    }
  }
  let prev = c.start[1];
  for (const s of c.stops) {
    if (s[1] <= prev) throw new PathConfigError("stops must run top to bottom");
    prev = s[1];
  }
  if (c.ent[1] <= prev) throw new PathConfigError("tunnel entry must be below the last stop");
  if (c.park[1] <= c.ent[1]) throw new PathConfigError("parking must be below the tunnel entry");
}

/** Band config with anchors applied. */
export function resolveConfig(band: PathBand, anchors: PathAnchors = {}): PathConfig {
  const base = PATH_CONFIGS[band] ?? DESKTOP;
  const stops = anchors.stops ?? base.stops;
  const merged = {
    ...base,
    start: anchors.start ?? base.start,
    stops: stops as PathConfig["stops"],
    ent: anchors.ent ?? base.ent,
    ex: anchors.ex ?? base.ex,
    park: anchors.park ?? base.park,
  };
  validateConfig(merged);
  return merged;
}

/** carlib.py lines 6-15: Bezier segments from start through stops, tunnel, hidden run, parking run. */
export function buildSegments(c: PathConfig): PathSegments {
  const segments: BezierSegment[] = [];
  let prev: Point = c.start;
  for (const b of c.stops) {
    const my = (prev[1] + b[1]) / 2;
    segments.push([prev, [prev[0], my], [b[0], my], b]);
    prev = b;
  }
  const y = c.park[1];
  const { ent, ex } = c;
  segments.push([prev, [prev[0], prev[1] + 130], [ent[0], ent[1] - 80], ent]);
  segments.push([ent, [ent[0], ent[1] + 420], [ex - 240, y], [ex, y]]);
  const hiddenIndex = segments.length - 1;
  segments.push([
    [ex, y],
    [ex + (c.park[0] - ex) * 0.6, y],
    [ex + (c.park[0] - ex) * 0.9, y],
    [c.park[0] + 40, y],
  ]);
  let d = `M${c.start[0]} 0`;
  segments.forEach(([, c1, c2, e], k) => {
    if (k === hiddenIndex + 1) return;
    d +=
      k === hiddenIndex
        ? ` M${e[0]} ${e[1]}`
        : ` C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${e[0]} ${e[1]}`;
  });
  return { segments, hiddenIndex, d };
}

/** Cubic Bezier at t. */
export function bezierAt(sg: BezierSegment, t: number): Point {
  const [p0, p1, p2, p3] = sg;
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const e = t * t * t;
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1],
  ];
}

/** carlib.py lines 17-27: 200 samples per segment plus the park point. */
export function samplePath(c: PathConfig, geo: PathSegments): SampledPath {
  const points: Point[] = [];
  const segmentIds: number[] = [];
  geo.segments.forEach((sg, k) => {
    for (let i = 0; i < SAMPLES_PER_SEGMENT; i += 1) {
      points.push(bezierAt(sg, i / SAMPLES_PER_SEGMENT));
      segmentIds.push(k);
    }
  });
  points.push(c.park);
  segmentIds.push(geo.segments.length - 1);
  const lengths: number[] = [0];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1] as Point;
    const b = points[i] as Point;
    lengths.push((lengths[i - 1] as number) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  let parkIndex = 0;
  let best = Infinity;
  points.forEach((p, i) => {
    const dist = Math.hypot(p[0] - c.park[0], p[1] - c.park[1]);
    if (dist < best) {
      best = dist;
      parkIndex = i;
    }
  });
  return {
    points,
    segmentIds,
    lengths,
    parkIndex,
    hiddenStart: segmentIds.indexOf(geo.hiddenIndex),
    parkRunStart: segmentIds.indexOf(geo.hiddenIndex + 1),
  };
}

/** Top-view car frame (`jr-drive`): percent of the ride, position, rotation, opacity. */
export interface CarKeyframe {
  percent: number;
  x: number;
  y: number;
  rotation: number;
  opacity: number;
}

/** Side-view car frame (`jr-drive2`): percent of the ride, left offset, opacity. */
export interface SideKeyframe {
  percent: number;
  x: number;
  opacity: number;
}

export interface PathKeyframes {
  car: CarKeyframe[];
  side: SideKeyframe[];
  /** Ride length in px (carlib `SVEND`); keyframe percents are of this. */
  rideLength: number;
}

const r = (v: number, digits: number): number => Number(v.toFixed(digits));

/** carlib.py lines 28-51. Percents 3 dp, positions 1 dp, as the prototype prints them. */
export function buildKeyframes(c: PathConfig, s: SampledPath): PathKeyframes {
  const { points: pts, lengths: L } = s;
  const y = c.park[1];
  const { ent } = c;
  const svEnd = y - c.endOffset;
  const se = svEnd - c.exitScroll;
  const pct = (v: number): number => (v / svEnd) * 100;
  const car: CarKeyframe[] = [];
  const frame = (q: number, x: number, yy: number, rot: number, op = 1): void => {
    car.push({ percent: r(q, 3), x: r(x, 1), y: r(yy, 1), rotation: r(rot, 1), opacity: op });
  };
  const at = (i: number): Point => pts[i] as Point;
  const step = (L[s.hiddenStart] as number) / SAMPLES_PER_SEGMENT;
  let nxt = 0;
  for (let i = 0; i < s.hiddenStart; i += 1) {
    if ((L[i] as number) >= nxt) {
      const [x, yy] = at(i);
      frame(pct(yy), x, yy, 180);
      nxt = (L[i] as number) + step;
    }
  }
  for (let i = s.hiddenStart; i < s.parkRunStart; i += 1) {
    const [x, yy] = at(i);
    const dist = Math.hypot(x - ent[0], yy - ent[1]);
    if (dist > 40) break;
    frame(pct(yy), x, yy, 180, dist < 8 ? 1 : 0);
  }
  frame(pct(ent[1] + 60), ent[0], ent[1] + 40, 180, 0);
  frame(pct(se) - 0.01, c.ex, y, 90, 0);

  const xOut = c.ex + c.xOut;
  const side: SideKeyframe[] = [
    { percent: 0, x: xOut, opacity: 0 },
    { percent: r(pct(se) - 0.01, 3), x: xOut, opacity: 0 },
  ];
  const atX = (xx: number): number => {
    let j = s.parkRunStart;
    while (j < s.parkIndex && at(j)[0] < xx) j += 1;
    return j;
  };
  for (let n = 0; n <= 40; n += 1) {
    const t = n / 40;
    const xx = xOut + (c.park[0] - xOut) * t;
    const [x, yy] = n === 40 ? c.park : at(atX(xx));
    const q = pct(se + t * (svEnd - se));
    frame(q, x, yy, 90, 0);
    side.push({ percent: r(q, 3), x: r(xx, 1), opacity: 1 });
  }
  return { car, side, rideLength: svEnd };
}

/** Band from viewport width (BUILD-SPEC section 6). Wide (>=1680) reuses desktop; any width maps to a band. */
export function bandForWidth(width: number): PathBand {
  if (!(width >= 600)) return "phone";
  if (width < 1024) return "tablet";
  return "desktop";
}

export interface BuiltPath {
  band: PathBand;
  config: PathConfig;
  /** SVG path `d` for the road. */
  d: string;
  segments: BezierSegment[];
  /** Index of the hidden (underground) segment. */
  hiddenIndex: number;
  samples: SampledPath;
  keyframes: PathKeyframes;
  /** Where the car ends up. */
  parking: Point;
}

/** Single entry point: road `d`, keyframes and parking for a band, from measured anchors or defaults. */
export function buildPath(band: PathBand, anchors?: PathAnchors): BuiltPath {
  const config = resolveConfig(band, anchors);
  const geo = buildSegments(config);
  const samples = samplePath(config, geo);
  return {
    band,
    config,
    d: geo.d,
    segments: geo.segments,
    hiddenIndex: geo.hiddenIndex,
    samples,
    keyframes: buildKeyframes(config, samples),
    parking: config.park,
  };
}
