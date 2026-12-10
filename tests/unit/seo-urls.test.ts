// E3-S06-T3: canonical and absolute URL builders.
import { describe, expect, it } from "vitest";
import { absoluteUrl, canonicalUrl, normalisePath } from "../../src/lib/seo";

const ORIGIN = "https://ropesric.com";

describe("seo url helpers", () => {
  it("keeps the root as /", () => {
    expect(normalisePath("/")).toBe("/");
    expect(canonicalUrl(ORIGIN, "/")).toBe("https://ropesric.com/");
  });

  it("strips trailing slashes so there is one canonical form", () => {
    expect(canonicalUrl(ORIGIN, "/services/")).toBe("https://ropesric.com/services");
    expect(canonicalUrl(ORIGIN, "/services")).toBe("https://ropesric.com/services");
    expect(canonicalUrl(ORIGIN, "/how-we-work//")).toBe("https://ropesric.com/how-we-work");
  });

  it("drops index.html", () => {
    expect(normalisePath("/why/index.html")).toBe("/why");
    expect(normalisePath("/index.html")).toBe("/");
  });

  it("makes asset paths absolute", () => {
    expect(absoluteUrl(ORIGIN, "/og/home.png")).toBe("https://ropesric.com/og/home.png");
  });
});
