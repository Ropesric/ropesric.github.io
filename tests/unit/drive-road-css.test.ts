// E4-S02: pure CSS generation from a built path (build time and runtime share it).
import { describe, expect, it } from "vitest";
import { buildPath } from "../../src/components/DriveRoad/path";
import {
  bandCss,
  keyframeNames,
  keyframesToCss,
  laneHeight,
  pieceVars,
  rangeEnd,
} from "../../src/components/DriveRoad/keyframes-css";

const bands = ["phone", "tablet", "desktop"] as const;

describe("keyframesToCss", () => {
  it.each(bands)("%s emits one car and one side @keyframes with the band names", (band) => {
    const css = keyframesToCss(buildPath(band), { unit: "pct" });
    const n = keyframeNames(band);
    expect(css).toContain(`@keyframes ${n.car}{`);
    expect(css).toContain(`@keyframes ${n.side}{`);
    expect(css.match(/@keyframes/g)).toHaveLength(2);
  });

  it("pct mode uses cqw/cqh translate, px mode uses pixels, never left/top", () => {
    const built = buildPath("desktop");
    const pct = keyframesToCss(built, { unit: "pct" });
    const px = keyframesToCss(built, { unit: "px" });
    expect(pct).toMatch(/translate:[\d.]+cqw [\d.]+cqh;/);
    expect(pct).not.toMatch(/translate:[^;}]*px/);
    expect(px).toMatch(/translate:[\d.]+px [\d.]+px;/);
    expect(px).not.toMatch(/cq[wh]/);
    for (const css of [pct, px]) expect(css).not.toMatch(/(^|[{;])(left|top):/);
  });

  it("first car frame is the road start, last side frame is the parking x", () => {
    const built = buildPath("desktop");
    const px = keyframesToCss(built, { unit: "px" });
    expect(px).toContain(
      "0%{translate:560px 0px;opacity:1;transform:translate(-50%,-50%) rotate(180deg)}",
    );
    expect(px).toContain("100%{translate:300px 0;opacity:1}");
  });

  it("honours custom names and measured anchors", () => {
    const measured = buildPath("desktop", { park: [320, 4300] });
    const css = keyframesToCss(measured, { unit: "px", names: { car: "c1", side: "s1" } });
    expect(css).toContain("@keyframes c1{");
    expect(css).toContain("@keyframes s1{");
    expect(css).toContain("100%{translate:320px 0;opacity:1}");
  });

  it("is deterministic and pure", () => {
    const a = keyframesToCss(buildPath("tablet"), { unit: "pct" });
    expect(keyframesToCss(buildPath("tablet"), { unit: "pct" })).toBe(a);
  });
});

describe("range and piece variables", () => {
  it("lane height is the parking row plus 60", () => {
    expect(laneHeight(buildPath("desktop"))).toBe(4339);
  });

  it("range end scales the ride by the lane height and centres the car", () => {
    const end = rangeEnd(buildPath("desktop"));
    expect(end).toMatch(/^calc\(\(100% - 100vh\) \* 0\.94\d+ \+ 50vh\)$/);
  });

  it("places the portal and sign by percent of the lane", () => {
    const vars = pieceVars(buildPath("desktop"));
    expect(vars).toContain("--dr-ent-x:46.429%");
    expect(vars).toContain("--dr-ent-y:80.203%");
    expect(vars).toMatch(/--dr-sign-x:34\.643%/);
  });

  it("wraps each band in its media query", () => {
    expect(bandCss(buildPath("phone"))).toMatch(/^@media \(max-width:599px\)\{/);
    expect(bandCss(buildPath("desktop"))).toMatch(/^@media \(min-width:1024px\)\{/);
  });
});

describe("parking variable", () => {
  it("places the parked car by percent of the lane width", () => {
    expect(pieceVars(buildPath("desktop"))).toContain("--dr-park-x:26.786%");
  });
});
