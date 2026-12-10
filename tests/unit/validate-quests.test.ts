// E7-S03: scripts/validate-quests.ts is the build gate. It must exit 0 on valid data and 1,
// naming file and field, on broken data. Runs on a temp copy so shipped data is never touched.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const root = resolve(__dirname, "../..");
const dataDir = join(root, "src/city/quests/data");
const tmp = mkdtempSync(join(tmpdir(), "validate-quests-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const run = (dir: string) =>
  spawnSync(process.execPath, [join(root, "scripts/validate-quests.ts"), dir], {
    cwd: root,
    encoding: "utf8",
  });

const copy = (name: string) => {
  const dir = join(tmp, name);
  cpSync(dataDir, dir, { recursive: true });
  return dir;
};

describe("validate-quests script", () => {
  it("exits 0 on a valid copy", () => {
    const r = run(copy("valid"));
    expect(r.stderr).toBe("");
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/validate-quests: OK \(1 quest/);
  });

  it("exits 1 on a broken copy and names the file and field", () => {
    const dir = copy("broken");
    const file = join(dir, "q1-get-found.quest.yaml");
    writeFileSync(file, readFileSync(file, "utf8").replace("pick: 2", "pick: 9"));
    const r = run(dir);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/validate-quests: FAILED/);
    expect(r.stderr).toContain("q1-get-found.quest.yaml");
    expect(r.stderr).toMatch(/steps\.1\.pick/);
  });

  it("exits 1 on an unknown npc, a missing directory and missing citizens", () => {
    const dir = copy("npc");
    const file = join(dir, "q1-get-found.quest.yaml");
    writeFileSync(file, readFileSync(file, "utf8").replace("npc: mira", "npc: nobody"));
    const r = run(dir);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/q1-get-found\.quest\.yaml: npc: unknown npc id "nobody"/);

    expect(run(join(tmp, "does-not-exist")).status).toBe(1);

    const noCitizens = copy("nocit");
    rmSync(join(noCitizens, "citizens.yaml"));
    const r3 = run(noCitizens);
    expect(r3.status).toBe(1);
    expect(r3.stderr).toMatch(/missing citizens\.yaml/);
  });

  it("passes on the shipped data", () => {
    expect(run(dataDir).status).toBe(0);
  });
});
