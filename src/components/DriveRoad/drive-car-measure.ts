/**
 * Pure helpers for <drive-car>: turn measured DOM positions into path anchors, and scroll deltas into a
 * direction. No DOM access, so they unit-test without a browser.
 */
import { PATH_CONFIGS } from "./path";
import type { BuiltPath, PathAnchors, PathBand, Point } from "./path";

/** Positions read from the page, in px, relative to the top of the lane. */
export interface MeasuredLane {
  /** Lane box width. */
  width: number;
  /** Lane box height (the road ends 60px below the parking row). */
  height: number;
  /** Lane left edge in the viewport (for keeping the side street on screen). */
  left: number;
  /** Vertical centre of each of the four stops. Anything but four entries falls back to the design values. */
  stopCenters: readonly number[];
  /** Top of the closing block. */
  closingTop: number;
}

export type ScrollDir = "down" | "up";

/** Space the lane leaves below the parking row (matches keyframes-css `LANE_BOTTOM`). */
const LANE_BOTTOM = 60;
/** The stops are laid out in bands this tall (drive-road.css). */
const STOP_BAND = 900;
/** Keep the side street at least this far from the viewport edge. */
const EDGE_MARGIN = 8;
/** Half the ground line, in side-street units: the widest piece left of the exit (pieceVars). */
const STREET_HALF = 90;
/** The tunnel arch stands this far left of the exit x (pieceVars `cx = ex - 20`). */
const STREET_OFFSET = 20;

/** Smallest exit x that keeps the ground line and arch inside the viewport. */
export function minExit(sideScale: number, laneLeft: number, widthScale = 1): number {
  const needPx = STREET_OFFSET + STREET_HALF * sideScale + EDGE_MARGIN - laneLeft;
  return Math.ceil(needPx / widthScale);
}

/**
 * Anchors from the real layout: stop y from where each stop sits, the tunnel entry from the closing block,
 * the parking row from the lane height. Design x values (the road's wiggle) come from the band config.
 */
export function anchorsFromMeasure(band: PathBand, m: MeasuredLane): PathAnchors {
  const base = PATH_CONFIGS[band];
  const widthScale = m.width / base.laneWidth;
  const stops: Point[] = base.stops.map((s, i): Point => {
    const y = m.stopCenters.length === 4 ? m.stopCenters[i] : undefined;
    return [s[0], y ?? s[1]];
  });
  const nominalEnd = base.stops[3][1] + STOP_BAND / 2;
  const ent: Point = [base.ent[0], m.closingTop + (base.ent[1] - nominalEnd)];
  const park: Point = [base.park[0], m.height - LANE_BOTTOM];
  const ex = Math.max(base.ex, minExit(base.sideScale, m.left, widthScale));
  return { stops, ent, park, ex };
}

/** Same path with every x scaled (the lane can be narrower than the band's design width, e.g. a 360px phone). */
export function scaleKeyframesX(built: BuiltPath, sx: number): BuiltPath {
  if (sx === 1) return built;
  const k = built.keyframes;
  const scale = (v: number): number => Number((v * sx).toFixed(1));
  return {
    ...built,
    keyframes: {
      ...k,
      car: k.car.map((f) => ({ ...f, x: scale(f.x) })),
      side: k.side.map((f) => ({ ...f, x: scale(f.x) })),
    },
  };
}

/** Scroll moves smaller than this many px are jitter and never change the car direction. */
export const SCROLL_JITTER_PX = 2;

/** Scroll direction from the anchor and current scroll positions. Unchanged when the move is under the jitter threshold. */
export function directionFromScroll(prevY: number, y: number, current: ScrollDir): ScrollDir {
  const delta = y - prevY;
  if (Math.abs(delta) < SCROLL_JITTER_PX) return current;
  return delta > 0 ? "down" : "up";
}

/** A frame with a ride percent (0 to 100) and numeric channels. */
export interface PercentFrame {
  percent: number;
}

/** Linear value of one channel at `percent` of the ride, clamped to the first and last frame. Frames are sorted. */
export function sampleChannel<T extends PercentFrame>(
  frames: readonly T[],
  percent: number,
  key: Exclude<keyof T, "percent">,
): number {
  const get = (f: T): number => f[key] as unknown as number;
  if (frames.length === 0) return 0;
  if (percent <= frames[0].percent) return get(frames[0]);
  const last = frames[frames.length - 1];
  if (percent >= last.percent) return get(last);
  for (let i = 1; i < frames.length; i++) {
    const b = frames[i];
    if (percent <= b.percent) {
      const a = frames[i - 1];
      const span = b.percent - a.percent;
      const t = span === 0 ? 1 : (percent - a.percent) / span;
      return get(a) + (get(b) - get(a)) * t;
    }
  }
  return get(last);
}

/** Scroll distance of the ride, matching the CSS `animation-range` (`cover 50vh` to `rangeEnd`). */
export function rideScrollLength(
  rideLength: number,
  laneHeightPx: number,
  boxHeight: number,
): number {
  return laneHeightPx <= 0 ? 0 : (rideLength / laneHeightPx) * boxHeight;
}
