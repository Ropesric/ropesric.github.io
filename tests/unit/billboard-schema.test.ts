// E2-S02: billboard note schema. A note is a [bracket] placeholder or a real note with a photo.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { billboardNote } from "../../src/content/schemas";

const why = parse(readFileSync(resolve(__dirname, "../../src/content/why.yaml"), "utf8")) as {
  notes: Record<string, unknown>[];
};

const placeholder = {
  photoAlt: "[Founder photo]",
  quote: "Sample quote.",
  name: "[Name]",
  role: "Founder",
  placeholder: true,
};
const real = {
  photo: "/images/sample.webp",
  photoAlt: "Portrait of Sam Example",
  quote: "Sample quote.",
  name: "Sam Example",
  role: "Owner",
  placeholder: false,
};

describe("billboardNote", () => {
  it("accepts each real why.yaml note", () => {
    expect(why.notes.length).toBeGreaterThan(0);
    why.notes.forEach((n, i) => {
      const r = billboardNote.safeParse(n);
      expect(r.success, `note ${i}: ${r.success ? "" : JSON.stringify(r.error.issues)}`).toBe(true);
    });
  });
  it("accepts a fake real note with only data (no code changes)", () => {
    expect(billboardNote.safeParse(real).success).toBe(true);
  });
  it("rejects placeholder:false with no photo", () => {
    const { photo: _photo, ...noPhoto } = real;
    expect(billboardNote.safeParse(noPhoto).success).toBe(false);
  });
  it("rejects placeholder:false with [brackets] in quote, name or role", () => {
    for (const k of ["quote", "name", "role"] as const)
      expect(billboardNote.safeParse({ ...real, [k]: "[Marker]" }).success, k).toBe(false);
  });
  it("rejects placeholder:true without a [bracket] in name", () => {
    expect(billboardNote.safeParse({ ...placeholder, name: "Sam Example" }).success).toBe(false);
  });
  it("rejects a bad photo path", () => {
    for (const bad of ["sample.webp", "https://example.com/a.jpg", "/images/a.txt", "/other/a.jpg"])
      expect(billboardNote.safeParse({ ...real, photo: bad }).success, bad).toBe(false);
  });
  it("rejects unknown keys and empty text", () => {
    expect(billboardNote.safeParse({ ...real, extra: 1 }).success).toBe(false);
    expect(billboardNote.safeParse({ ...real, quote: "" }).success).toBe(false);
  });
});
