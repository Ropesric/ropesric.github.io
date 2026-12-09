// E2-S01: every YAML file passes its schema, and the schemas reject the bad inputs the brief names.
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  homeSchema,
  link,
  processSchema,
  servicesSchema,
  siteSchema,
  whySchema,
} from "../../src/content/schemas";

const dir = resolve(__dirname, "../../src/content");
const raw = (n: string) => readFileSync(join(dir, `${n}.yaml`), "utf8");
const load = (n: string) => parse(raw(n)) as Record<string, unknown>;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

const SCHEMAS = {
  site: siteSchema,
  home: homeSchema,
  services: servicesSchema,
  process: processSchema,
  why: whySchema,
} as const;
const NAMES = Object.keys(SCHEMAS) as (keyof typeof SCHEMAS)[];

describe("real YAML files pass their schema", () => {
  for (const n of NAMES) {
    it(`${n}.yaml`, () => {
      const r = SCHEMAS[n].safeParse(load(n));
      expect(r.success, r.success ? "" : JSON.stringify(r.error.issues)).toBe(true);
    });
  }
  it("every src/content/*.yaml is covered by a schema", () => {
    const files = readdirSync(dir)
      .filter((f) => f.endsWith(".yaml"))
      .map((f) => f.replace(/\.yaml$/, ""))
      .sort();
    expect(files).toEqual([...NAMES].sort());
  });
});

describe("schemas reject bad copy", () => {
  it("missing headline (home)", () => {
    const d = clone(load("home")) as Record<string, unknown>;
    delete d.headline;
    const r = homeSchema.safeParse(d);
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.some((i) => i.path[0] === "headline")).toBe(true);
  });
  it("missing headline (services, process, why)", () => {
    for (const n of ["services", "process", "why"] as const) {
      const d = clone(load(n));
      delete d.headline;
      expect(SCHEMAS[n].safeParse(d).success, n).toBe(false);
    }
  });
  it("empty string", () => {
    const d = clone(load("site"));
    d.brand = "";
    expect(siteSchema.safeParse(d).success).toBe(false);
  });
  it("empty string deep in the tree", () => {
    const d = clone(load("process")) as { chapters: { steps: { ai: string }[] }[] };
    d.chapters[0].steps[0].ai = "";
    expect(processSchema.safeParse(d).success).toBe(false);
  });
  it("unknown key (strict) at top level and nested", () => {
    const top = { ...clone(load("services")), extra: "x" };
    expect(servicesSchema.safeParse(top).success).toBe(false);
    const nested = clone(load("home")) as { cta: Record<string, string> };
    nested.cta.surprise = "x";
    expect(homeSchema.safeParse(nested).success).toBe(false);
  });
  it("link that is neither a site path nor mailto:", () => {
    for (const bad of [
      "https://example.com",
      "//example.com",
      "services",
      "mailto:",
      "tel:5550100",
    ])
      expect(link.safeParse(bad).success, bad).toBe(false);
    for (const ok of ["/services", "/#top", "mailto:name@example.com"])
      expect(link.safeParse(ok).success, ok).toBe(true);
  });
  it("bad nav link is rejected inside site", () => {
    const d = clone(load("site")) as { nav: { href: string }[] };
    d.nav[0].href = "https://example.com";
    expect(siteSchema.safeParse(d).success).toBe(false);
  });
  it("fictional content must be marked illustrative: true", () => {
    const h = clone(load("home")) as { stops: { illustrative?: boolean }[] };
    h.stops[0].illustrative = false;
    expect(homeSchema.safeParse(h).success).toBe(false);
    const w = clone(load("why")) as { notes: Record<string, unknown>[] };
    delete w.notes[0].placeholder;
    expect(whySchema.safeParse(w).success).toBe(false);
    // An unmarked fictional note (no photo, not a placeholder) must fail too.
    w.notes[0].placeholder = false;
    expect(whySchema.safeParse(w).success).toBe(false);
  });
});

describe("content guardrails across all YAML", () => {
  it("the email address appears only in site.yaml", () => {
    for (const n of NAMES.filter((x) => x !== "site")) expect(raw(n), n).not.toContain("@");
    expect(raw("site")).toContain("@");
  });
  it("every mock item is illustrative and every billboard note is marked or real", () => {
    const home = load("home") as { stops: { mock?: unknown; illustrative?: boolean }[] };
    for (const s of home.stops) if (s.mock) expect(s.illustrative).toBe(true);
    const why = load("why") as {
      notes: { placeholder: boolean; photo?: string; photoAlt: string; name: string }[];
    };
    expect(why.notes.length).toBeGreaterThan(0);
    for (const n of why.notes) {
      if (n.placeholder) {
        expect(n.name, "placeholder name keeps [brackets]").toMatch(/\[[^\]]+\]/);
        expect(n.photoAlt, "placeholder alt keeps [brackets]").toMatch(/\[[^\]]+\]/);
      } else {
        expect(n.photo, "real note needs a photo").toMatch(/^\/images\/\S+\.\w+$/);
      }
    }
  });
  it("no price patterns", () => {
    const PRICE = /[$€£]\s?\d|\/\s?mo\b|\/\s?month|per month/i;
    for (const n of NAMES) expect(raw(n).match(PRICE), n).toBeNull();
  });
});
