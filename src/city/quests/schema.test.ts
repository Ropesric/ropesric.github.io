import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { QuestValidationError, parseQuestCatalog, parseQuestYaml } from "./parse.ts";

const dataDir = resolve(__dirname, "data");
const sampleSource = readFileSync(resolve(dataDir, "q1-get-found.quest.yaml"), "utf8");
const citizensSource = readFileSync(resolve(dataDir, "citizens.yaml"), "utf8");

type Doc = Record<string, unknown> & { steps: Record<string, unknown>[] };
const sample = (): Doc => parse(sampleSource) as Doc;
const toYaml = (doc: unknown): string => stringify(doc);

function issuesOf(run: () => unknown): readonly string[] {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(QuestValidationError);
    return (error as QuestValidationError).issues;
  }
  throw new Error("expected a QuestValidationError");
}

const quest = (doc: unknown, file = "bad.quest.yaml") => parseQuestYaml(toYaml(doc), file);

describe("quest schema", () => {
  it("accepts the sample quest", () => {
    const parsed = parseQuestYaml(sampleSource, "q1.quest.yaml");
    expect(parsed.id).toBe("q1-get-found");
    expect(parsed.steps.map((s) => s.type)).toEqual(["dialog", "build", "result"]);
    expect(parsed.reward.badge).toBe("open-sign");
  });

  it("accepts a quest with the optional rule step in order", () => {
    const doc = sample();
    doc.steps.splice(2, 0, {
      type: "rule",
      text: "A human checks every page before it goes live.",
    });
    expect(quest(doc).steps.map((s) => s.type)).toEqual(["dialog", "build", "rule", "result"]);
  });

  it("rejects a step out of order, naming steps.N.type and the file", () => {
    const doc = sample();
    doc.steps = [doc.steps[0], doc.steps[2], doc.steps[1]];
    const issues = issuesOf(() => quest(doc));
    expect(issues.some((i) => i.startsWith("bad.quest.yaml: steps.") && i.includes(".type:"))).toBe(
      true,
    );
    expect(issues.join("\n")).toMatch(/out of order/);
  });

  it("rejects a repeated step type", () => {
    const doc = sample();
    doc.steps.splice(1, 0, { type: "dialog", lines: ["Again."] });
    const issues = issuesOf(() => quest(doc));
    expect(issues.join("\n")).toMatch(/steps\.1\.type: .*repeats/);
  });

  it("rejects pick larger than the number of choices", () => {
    const doc = sample();
    (doc.steps[1] as { pick: number }).pick = 9;
    const issues = issuesOf(() => quest(doc));
    expect(issues.join("\n")).toMatch(/steps\.1\.pick: pick \(9\) is larger than/);
  });

  it("rejects duplicate choice ids", () => {
    const doc = sample();
    const choices = (doc.steps[1] as { choices: { id: string }[] }).choices;
    choices[1].id = choices[0].id;
    expect(issuesOf(() => quest(doc)).join("\n")).toMatch(/steps\.1\.choices\.1\.id: duplicate/);
  });

  it("rejects a quest that is not marked illustrative", () => {
    const doc = sample();
    delete doc.illustrative;
    expect(issuesOf(() => quest(doc)).join("\n")).toMatch(/bad\.quest\.yaml: illustrative:/);
    doc.illustrative = false;
    expect(issuesOf(() => quest(doc)).join("\n")).toMatch(/illustrative: .*illustrative/);
  });

  it("rejects missing reward fields", () => {
    const noBadge = sample();
    noBadge.reward = { title: "Open Sign" };
    expect(issuesOf(() => quest(noBadge)).join("\n")).toMatch(/reward\.badge/);
    const noTitle = sample();
    noTitle.reward = { badge: "open-sign" };
    expect(issuesOf(() => quest(noTitle)).join("\n")).toMatch(/reward\.title/);
    const noReward = sample();
    delete noReward.reward;
    expect(issuesOf(() => quest(noReward)).join("\n")).toMatch(/reward/);
  });

  it("rejects an unknown step type with steps.N.type in the message", () => {
    const doc = sample();
    doc.steps[1] = { type: "quiz", prompt: "x" };
    const issues = issuesOf(() => quest(doc));
    expect(issues.join("\n")).toMatch(/bad\.quest\.yaml: steps\.1\.type:/);
  });

  it("rejects unknown keys, bad slugs and invalid YAML", () => {
    const extra = { ...sample(), surprise: true };
    expect(issuesOf(() => quest(extra)).join("\n")).toMatch(/surprise|Unrecognized/i);
    const slug = { ...sample(), id: "Not A Slug" };
    expect(issuesOf(() => quest(slug)).join("\n")).toMatch(/id: .*slug/);
    expect(issuesOf(() => parseQuestYaml("id: [unclosed", "broken.yaml")).join("\n")).toMatch(
      /broken\.yaml: invalid YAML/,
    );
  });

  it("requires first step dialog, a build step and a final result step", () => {
    const noDialog = sample();
    noDialog.steps = noDialog.steps.slice(1);
    expect(issuesOf(() => quest(noDialog)).join("\n")).toMatch(/first step must be dialog/);
    const noBuild = sample();
    noBuild.steps = [noBuild.steps[0], noBuild.steps[2]];
    expect(issuesOf(() => quest(noBuild)).join("\n")).toMatch(/needs a build step/);
    const noResult = sample();
    noResult.steps = noResult.steps.slice(0, 2);
    expect(issuesOf(() => quest(noResult)).join("\n")).toMatch(/last step must be result/);
  });
});

describe("quest catalog cross-checks", () => {
  const src = (file: string, doc: unknown) => ({ file, source: toYaml(doc) });
  const base = { file: "citizens.yaml", source: citizensSource };

  it("accepts the shipped data", () => {
    const catalog = parseQuestCatalog(base, [{ file: "q1.quest.yaml", source: sampleSource }]);
    expect(catalog.quests).toHaveLength(1);
    expect(catalog.citizens.length).toBeGreaterThan(0);
    expect(catalog.questById("q1-get-found")?.npc).toBe("mira");
    expect(catalog.questById("nope")).toBeUndefined();
  });

  it("reports duplicate quest ids with both files", () => {
    const issues = issuesOf(() =>
      parseQuestCatalog(base, [
        src("a.quest.yaml", sample()),
        src("b.quest.yaml", { ...sample(), reward: { badge: "other", title: "Other" } }),
      ]),
    );
    expect(issues.join("\n")).toMatch(
      /b\.quest\.yaml: id: duplicate quest id "q1-get-found" \(also in a\.quest\.yaml\)/,
    );
  });

  it("reports duplicate badges", () => {
    const issues = issuesOf(() =>
      parseQuestCatalog(base, [
        src("a.quest.yaml", sample()),
        src("b.quest.yaml", { ...sample(), id: "q2-other" }),
      ]),
    );
    expect(issues.join("\n")).toMatch(/b\.quest\.yaml: reward\.badge: duplicate badge "open-sign"/);
  });

  it("reports an unknown npc", () => {
    const issues = issuesOf(() =>
      parseQuestCatalog(base, [src("a.quest.yaml", { ...sample(), npc: "nobody" })]),
    );
    expect(issues.join("\n")).toMatch(/a\.quest\.yaml: npc: unknown npc id "nobody"/);
  });

  it("reports a district that does not match the npc", () => {
    const issues = issuesOf(() =>
      parseQuestCatalog(base, [src("a.quest.yaml", { ...sample(), district: "library-hill" })]),
    );
    expect(issues.join("\n")).toMatch(/a\.quest\.yaml: district: .*does not match mira/);
  });

  it("reports duplicate citizens and an empty quest list", () => {
    const dup = {
      citizens: [
        { id: "pip", name: "Pip", role: "guide", district: "gate-plaza", illustrative: true },
        { id: "pip", name: "Pip 2", role: "guide", district: "gate-plaza", illustrative: true },
      ],
    };
    expect(
      issuesOf(() =>
        parseQuestCatalog({ file: "c.yaml", source: toYaml(dup) }, [
          { file: "q.quest.yaml", source: sampleSource },
        ]),
      ).join("\n"),
    ).toMatch(/c\.yaml: citizens\.1\.id: duplicate citizen id "pip"/);
    expect(issuesOf(() => parseQuestCatalog(base, [])).join("\n")).toMatch(/no quest files found/);
  });
});
