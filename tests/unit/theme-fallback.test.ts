import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../..");
const css = readFileSync(join(root, "src/styles/tokens.css"), "utf8");

function declarations(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi))
    out[m[1]] = m[2].replace(/\/\*.*?\*\//g, "").trim();
  return out;
}

/** Merge every plain `selector { ... }` block with this exact selector. */
function blocks(selector: string): Record<string, string> {
  let out: Record<string, string> = {};
  const re = new RegExp(
    "(^|\\n)" + selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\{([^}]*)\\}",
    "g",
  );
  for (const m of css.matchAll(re)) out = { ...out, ...declarations(m[2]) };
  return out;
}

function fallbackBlock(): Record<string, string> {
  const start = css.indexOf("@media (prefers-color-scheme: dark)");
  if (start < 0) throw new Error("Missing prefers-color-scheme: dark fallback");
  const open = css.indexOf(":root:not([data-theme])", start);
  const body = css.slice(css.indexOf("{", open) + 1, css.indexOf("}", open));
  return declarations(body);
}

describe("no-JS dark fallback equals the night theme", () => {
  const night = blocks('[data-theme="night"]');
  const fallback = fallbackBlock();

  it("has night tokens to compare", () => {
    expect(Object.keys(night).length).toBeGreaterThan(8);
  });

  it("every night token is repeated with the same value in the fallback", () => {
    for (const [k, v] of Object.entries(night)) {
      expect(fallback[k], `${k} missing from fallback`).toBeDefined();
      expect(fallback[k], k).toBe(v);
    }
  });

  it("the fallback adds no token that night does not have", () => {
    for (const k of Object.keys(fallback)) expect(night[k], `${k} not in night`).toBeDefined();
  });
});

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith(".html") ? [p] : [];
  });
}

const distMissing = !existsSync(join(root, "dist/index.html"));

describe("CSP parity: inline script hashes", () => {
  it.skipIf(distMissing)("one inline script per page, hashed in public/_headers", () => {
    const headers = readFileSync(join(root, "public/_headers"), "utf8");
    const scriptSrc = /script-src([^;\n]*)/.exec(headers)?.[1] ?? "";
    const pages = htmlFiles(join(root, "dist"));
    expect(pages.length).toBeGreaterThan(0);
    for (const file of pages) {
      const html = readFileSync(file, "utf8");
      const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/gi)];
      expect(inline.length, `${file}: inline scripts`).toBe(1);
      const hash = createHash("sha256").update(inline[0][2]).digest("base64");
      expect(scriptSrc, `${file}: hash ${hash}`).toContain(`'sha256-${hash}'`);
    }
  });
});
