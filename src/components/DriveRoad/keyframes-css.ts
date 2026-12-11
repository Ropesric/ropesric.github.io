/**
 * Pure CSS generation for the road and the car. No DOM, no three.js.
 *
 * Used twice: at build time by DriveRoad.astro (defaults from `buildPath(band)`, so
 * the no-JS page has a correct static road) and at runtime by <drive-car> (T4), which
 * re-measures the stops and calls `keyframesToCss(buildPath(band, measured), { unit: "px" })`.
 */
import type { BuiltPath, PathBand } from "./path";

export type KeyframeUnit = "pct" | "px";

export interface KeyframeOptions {
  /** `pct`: translate in container units (cqw/cqh) of the lane box, which is a size container (stretches with the page). `px`: measured pixels. */
  unit: KeyframeUnit;
  /** Override the generated @keyframes names (the runtime uses its own so it can replace the build ones). */
  names?: { car: string; side: string };
}

/** Space below the parking row inside the lane (carlib lane height = park y + 60). */
const LANE_BOTTOM = 60;
/** Ground line sits this far below the parking row (carlib 4303 vs 4279). */
const GROUND_DROP = 24;

export function laneHeight(built: BuiltPath): number {
  return built.config.park[1] + LANE_BOTTOM;
}

export function keyframeNames(band: PathBand): { car: string; side: string } {
  return { car: `drive-car-${band}`, side: `drive-side-${band}` };
}

const fixed = (v: number, digits = 3): string => String(Number(v.toFixed(digits)));

/** `@keyframes` for the top-view car (translate, rotate, opacity) and the side-view car (translate, opacity).
 * Position uses the individual `translate` property, never left/top, so scrolling moves the cars on the
 * compositor and causes no layout shift. The cars sit at left:0/top:0 (see drive-road.css). */
export function keyframesToCss(built: BuiltPath, opts: KeyframeOptions): string {
  const { car, side } = opts.names ?? keyframeNames(built.band);
  const w = built.config.laneWidth;
  const h = laneHeight(built);
  const x = (v: number): string =>
    opts.unit === "pct" ? `${fixed((v / w) * 100)}cqw` : `${fixed(v, 1)}px`;
  const y = (v: number): string =>
    opts.unit === "pct" ? `${fixed((v / h) * 100)}cqh` : `${fixed(v, 1)}px`;
  const topFrames = built.keyframes.car
    .map(
      (f) =>
        `${fixed(f.percent)}%{translate:${x(f.x)} ${y(f.y)};opacity:${f.opacity};` +
        `transform:translate(-50%,-50%) rotate(${f.rotation}deg)}`,
    )
    .join("");
  const sideFrames = built.keyframes.side
    .map((f) => `${fixed(f.percent)}%{translate:${x(f.x)} 0;opacity:${f.opacity}}`)
    .join("");
  return `@keyframes ${car}{${topFrames}}@keyframes ${side}{${sideFrames}}`;
}

/**
 * End of the scroll range, as an `animation-range` offset on the lane's view timeline.
 * The car is at viewport centre, so a lane y of `k * laneHeight` sits at
 * `(100% - 100vh) * k + 50vh` of the `cover` range. `k` is the ride length over the lane height,
 * which keeps the ride in step with the content even when the lane is stretched.
 */
export function rangeEnd(built: BuiltPath): string {
  return `calc((100% - 100vh) * ${fixed(built.keyframes.rideLength / laneHeight(built), 5)} + 50vh)`;
}

/** Percent of the lane box, for a point given in the band's design coordinates. */
function pct(v: number, total: number): string {
  return `${fixed((v / total) * 100)}%`;
}

/**
 * Custom properties placing the portal, side street, ground line and STOP sign by percent of the
 * lane box. `<drive-car>` may override them with measured pixels.
 */
export function pieceVars(built: BuiltPath): string {
  const c = built.config;
  const w = c.laneWidth;
  const h = laneHeight(built);
  const cx = c.ex - 20;
  const ground = c.park[1] + GROUND_DROP;
  const groundStart = cx - 90 * c.sideScale;
  return [
    `--dr-ent-x:${pct(c.ent[0], w)}`,
    `--dr-ent-y:${pct(c.ent[1], h)}`,
    `--dr-pk:${c.portalScale}`,
    `--dr-st-x:${pct(cx, w)}`,
    `--dr-st-y:${pct(ground, h)}`,
    `--dr-sk:${c.sideScale}`,
    `--dr-gr-x:${pct(groundStart, w)}`,
    `--dr-gr-w:${pct(c.groundEnd - groundStart, w)}`,
    `--dr-sign-x:${pct(c.signX, w)}`,
    `--dr-park-x:${pct(c.park[0], w)}`,
    `--dr-range-end:${rangeEnd(built)}`,
  ].join(";");
}

const MEDIA: Record<PathBand, string> = {
  phone: "(max-width:599px)",
  tablet: "(min-width:600px) and (max-width:1023px)",
  desktop: "(min-width:1024px)",
};

/** Everything the build emits for one band, wrapped in its media query. */
export function bandCss(built: BuiltPath): string {
  const names = keyframeNames(built.band);
  return (
    `@media ${MEDIA[built.band]}{` +
    `.drive-road{${pieceVars(built)};--dr-car-name:${names.car};--dr-side-name:${names.side}}` +
    `${keyframesToCss(built, { unit: "pct" })}}`
  );
}
