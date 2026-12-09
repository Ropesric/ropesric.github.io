import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import stylelint from "stylelint";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../..");
const fixture = (name: string) => readFileSync(resolve(__dirname, "fixtures", name), "utf8");
const RULE = "ropesric/no-raw-colors";

async function lintAs(fixtureName: string, codeFilename: string) {
  const result = await stylelint.lint({
    code: fixture(fixtureName),
    codeFilename: resolve(root, codeFilename),
    configFile: resolve(root, "stylelint.config.mjs"),
  });
  return result.results[0].warnings;
}

describe(RULE, () => {
  it("flags a raw hex colour in a component CSS file", async () => {
    const warnings = await lintAs("raw-hex.css", "src/components/Card.css");
    const hits = warnings.filter((w) => w.rule === RULE);
    expect(hits).toHaveLength(1);
    expect(hits[0].line).toBe(2);
    expect(hits[0].text).toContain("#B52D4B");
  });

  it("flags rgb(), rgba() and hsl() colours in a component CSS file", async () => {
    const warnings = await lintAs("raw-rgb.css", "src/components/Card.css");
    const hits = warnings.filter((w) => w.rule === RULE);
    expect(hits.map((w) => w.line)).toEqual([2, 3, 4]);
  });

  it("allows raw colours inside src/styles/tokens.css", async () => {
    const warnings = await lintAs("tokens-source.css", "src/styles/tokens.css");
    expect(warnings.filter((w) => w.rule === RULE)).toEqual([]);
  });

  it("allows var(--color-*) usage in component CSS", async () => {
    const warnings = await lintAs("token-usage.css", "src/components/Card.css");
    expect(warnings).toEqual([]);
  });
});
