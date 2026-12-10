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

  it("rejects unknown keys", () => {
    expect(() => homeSchema.parse({ ...home, extra: "x" })).toThrow();
  });
});

describe("Home page has no hard-coded copy", () => {
  const sources = ["src/pages/index.astro", "src/components/HomeHero/HomeHero.astro"].map(read);

  it("does not contain the hero or ride pass strings", () => {
    const strings = [
      home.eyebrow,
      home.headline.line1,
      home.headline.line2,
      home.lede,
      home.scrollHint,
      home.ridePass.label,
      home.ridePass.meta,
      home.scrollStart,
    ];
    for (const src of sources) for (const s of strings) expect(src).not.toContain(s);
  });
});
