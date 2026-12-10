/**
 * Car path configuration, copied from design/generators (no values invented).
 * Sources: DESKTOP in home_car.py; tablet and phone are the arguments of
 * build() in resp_home.py (RX, wig, LW, lane_left, HK, ENT_Y, K, xout).
 *
 * Anchors (stops, tunnel entry, exit, parking) are defaults here. The real
 * page supplies measured positions through `buildPath(band, anchors)`.
 */

export type Point = readonly [number, number];

/** Breakpoint band (BUILD-SPEC section 6). Wide (>=1680) reuses desktop. */
export type PathBand = "phone" | "tablet" | "desktop";

export interface PathConfig {
  /** Road start (x, 0). carlib `start`. */
  start: Point;
  /** Exactly four stops, top to bottom. carlib `stops`. */
  stops: readonly [Point, Point, Point, Point];
  /** Tunnel entry (top-down portal). carlib `ENT`. */
  ent: Point;
  /** Side-exit x; the exit y is `park[1]`. carlib `EX`. */
  ex: number;
  /** Parking spot. carlib `PARK`. */
  park: Point;
  /** Scroll length after the exit y where the ride ends. carlib `endoff` (default 180). */
  endOffset: number;
  /** Scroll length of the side-view run. carlib `exitscroll` (default 270). */
  exitScroll: number;
  /** Side car start offset from the exit x. carlib `xout` (default 74). */
  xOut: number;
  /** Lane top offset (carlib `JT`). */
  laneTop: number;
  /** Lane width (carlib `LW`). */
  laneWidth: number;
  /** Lane left CSS value (carlib `lane_left`). */
  laneLeft: string;
  /** Top portal scale (carlib `HK`, default 1). */
  portalScale: number;
  /** Side portal scale (carlib `K`, default 1). */
  sideScale: number;
  /** Stop sign x (carlib `sign_x`). */
  signX: number;
  /** Ground line end x (carlib `ground_end`). */
  groundEnd: number;
}

const DEFAULTS = { endOffset: 180, exitScroll: 270, xOut: 74, laneTop: 240 } as const;

function stopsFor(rx: number, wig: number): PathConfig["stops"] {
  return [
    [rx + wig, 450],
    [rx - wig, 1350],
    [rx + wig, 2250],
    [rx - wig, 3150],
  ];
}

/** home_car.py DESKTOP. Also used for wide (>=1680). */
export const DESKTOP: PathConfig = {
  ...DEFAULTS,
  laneWidth: 1120,
  laneLeft: "calc(50% - 560px)",
  start: [560, 0],
  stops: [
    [600, 450],
    [520, 1350],
    [600, 2250],
    [520, 3150],
  ],
  park: [300, 4279],
  ent: [520, 3480],
  ex: 40,
  portalScale: 1,
  sideScale: 1,
  signX: 388,
  groundEnd: 402,
};

/**
 * resp_home.py build('HomeG_Tablet', 834, LW=760, RX=380, wig=24, extra=.72, HK=1).
 * park, ex, signX and groundEnd are derived there from a measured slab
 * (measure.py, not in the repo); the first-pass values from build() are used
 * as defaults (PARK 300,4279, EX 40, sign_x 388, ground_end 402) and
 * K=.72 is the `extra` argument. Real positions arrive as anchors.
 */
export const TABLET: PathConfig = {
  ...DEFAULTS,
  laneWidth: 760,
  laneLeft: "calc(50% - 380px)",
  start: [380, 0],
  stops: stopsFor(380, 24),
  park: [300, 4279],
  ent: [380 - 24, 3480],
  ex: 40,
  portalScale: 1,
  sideScale: 0.72,
  signX: 388,
  groundEnd: 402,
};

/**
 * resp_home.py build('HomeG_Phone', 390, LW=390, RX=50, wig=5, HK=.7, ENT_Y=3700),
 * strip mode: PX=LW-112, EX=34, sign_x=LW-44, ground_end=LW-14, K=.62, xout=52.
 * Park y is `slab.b+100` from a measured slab; the first-pass Y 4279 is the default.
 */
export const PHONE: PathConfig = {
  ...DEFAULTS,
  xOut: 52,
  laneWidth: 390,
  laneLeft: "0px",
  start: [50, 0],
  stops: stopsFor(50, 5),
  park: [390 - 112, 4279],
  ent: [50 - 5, 3700],
  ex: 34,
  portalScale: 0.7,
  sideScale: 0.62,
  signX: 390 - 44,
  groundEnd: 390 - 14,
};

export const PATH_CONFIGS: Readonly<Record<PathBand, PathConfig>> = {
  phone: PHONE,
  tablet: TABLET,
  desktop: DESKTOP,
};
