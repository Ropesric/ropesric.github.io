// E3-S07-T1: the /city banner copy lives in site.yaml and is checked by the strict city schema.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { cityPageCopy, siteSchema } from "../../src/content/schemas";

const raw = readFileSync(join(resolve(__dirname, "../../src/content"), "site.yaml"), "utf8");
const site = parse(raw) as { pages: { city: Record<string, unknown> } };
const city = site.pages.city;

describe("city banner content", () => {
  it("site.yaml parses with the strict site schema", () => {
    expect(siteSchema.safeParse(parse(raw)).success).toBe(true);
  });

  it("accepts the full banner fields", () => {
    expect(cityPageCopy.safeParse(city).success).toBe(true);
  });

  it("rejects a missing heading", () => {
    const { heading: _heading, ...rest } = city;
    expect(cityPageCopy.safeParse(rest).success).toBe(false);
  });

  it.each(["eyebrow", "body", "note", "servicesLabel", "servicesHref"])(
    "rejects a missing %s",
    (key) => {
      const copy = { ...city };
      delete copy[key];
      expect(cityPageCopy.safeParse(copy).success).toBe(false);
    },
  );

  it("rejects an unknown key", () => {
    expect(cityPageCopy.safeParse({ ...city, extra: "x" }).success).toBe(false);
  });

  it("uses the agreed copy, a short h1, and links to /services", () => {
    expect(city.eyebrow).toBe("Under construction");
    expect(city.heading).toBe("Ropesric City is being built");
    expect(String(city.heading).split(/\s+/).length).toBeLessThanOrEqual(8);
    expect(city.note).toBe("Hard hats on.");
    expect(city.servicesLabel).toBe("See our services");
    expect(city.servicesHref).toBe("/services");
  });
});
