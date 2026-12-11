// E3-S01: home.yaml parses with its schema, and the page and Home components hold no literal copy.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { homeSchema } from "../../src/content/schemas";

const root = resolve(__dirname, "../..");
const read = (p: string) => readFileSync(resolve(root, p), "utf8");
const home = homeSchema.parse(parse(read("src/content/home.yaml")));

describe("home.yaml", () => {
  it("parses with the home schema", () => {
    expect(home.stops).toHaveLength(4);
  });

  it("has the road art labels", () => {
    expect(home.road.stop).toBe("STOP");
    expect(home.road.tunnel.length).toBeGreaterThan(0);
  });

  it("rejects an unknown road key", () => {
    expect(() => homeSchema.parse({ ...home, road: { ...home.road, extra: "x" } })).toThrow();
  });

  it("rejects unknown keys", () => {
    expect(() => homeSchema.parse({ ...home, extra: "x" })).toThrow();
  });
});

describe("Home page has no hard-coded copy", () => {
  const sources = [
    "src/pages/index.astro",
    "src/components/HomeHero/HomeHero.astro",
    "src/components/HomeStops/HomeStops.astro",
    "src/components/HomeClosing/HomeClosing.astro",
  ].map(read);

  it("does not contain the hero or ride pass strings", () => {
    const strings = [
      home.eyebrow,
      home.headline.line2,
      home.lede,
      home.scrollHint,
      home.ridePass.label,
      home.ridePass.meta,
      home.scrollStart,
    ];
    for (const src of sources) for (const s of strings) expect(src).not.toContain(s);
  });

  it("does not contain the site.yaml home heading", () => {
    const { heading } = parse(read("src/content/site.yaml")).pages.home;
    for (const src of sources) expect(src).not.toContain(heading);
  });

  it("does not contain any stop strings", () => {
    for (const stop of home.stops) {
      const strings = [
        stop.eyebrow,
        stop.headline,
        stop.body,
        stop.link.label,
        ...stop.mock,
      ].filter((t) => t.length > 6);
      for (const src of sources) for (const t of strings) expect(src).not.toContain(t);
    }
  });
});

describe("Home closing has no hard-coded copy", () => {
  it("does not contain the closing strings", () => {
    const sources = ["src/pages/index.astro", "src/components/HomeClosing/HomeClosing.astro"].map(
      read,
    );
    const strings = [
      home.closing.headline,
      home.closing.line1,
      home.closing.line2,
      home.closing.gateHint,
    ];
    for (const src of sources) for (const s of strings) expect(src).not.toContain(s);
  });
});

describe("Home road art has no hard-coded copy", () => {
  it("does not contain the road labels", () => {
    const sources = ["src/pages/index.astro", "src/components/DriveRoad/DriveRoad.astro"].map(read);
    for (const src of sources) {
      expect(src).not.toContain(home.road.tunnel);
      expect(src).not.toMatch(/>\s*STOP\s*</);
    }
  });
});

describe("Home CTA has no hard-coded copy", () => {
  it("does not contain the cta strings", () => {
    const sources = ["src/pages/index.astro", "src/components/HomeCta/HomeCta.astro"].map(read);
    for (const src of sources) {
      expect(src).not.toContain(home.cta.headline);
      expect(src).not.toContain(home.cta.body);
    }
  });
});
