import { describe, expect, it } from "vitest";
import { QuestEngine } from "./QuestEngine";
import { SAVE_KEY, QuestSave, attachQuestSave, defaultSave } from "./QuestSave";
import type { StorageLike } from "./QuestSave";
import { makeEngine } from "./test-utils";

const QID = "q1-get-found";

class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

const throwing: StorageLike = {
  getItem() {
    throw new Error("denied");
  },
  setItem() {
    throw new Error("full");
  },
  removeItem() {
    throw new Error("denied");
  },
};

const seeded = (value: unknown) => {
  const s = new MemoryStorage();
  s.setItem(SAVE_KEY, typeof value === "string" ? value : JSON.stringify(value));
  return s;
};

describe("QuestSave status", () => {
  it("none when nothing is saved, with defaults", () => {
    const save = new QuestSave(new MemoryStorage());
    expect(save.status).toBe("none");
    expect(save.value).toEqual(defaultSave());
  });

  it("loaded for a valid save", () => {
    const save = new QuestSave(seeded({ ...defaultSave(), questsDone: [QID], sparks: ["s1"] }));
    expect(save.status).toBe("loaded");
    expect(save.value.questsDone).toEqual([QID]);
    expect(save.value.sparks).toEqual(["s1"]);
  });

  it.each([
    ["bad JSON", "{not json"],
    ["old version", { ...defaultSave(), version: 0 }],
    ["wrong shape (array)", []],
    ["wrong shape (string)", "just text"],
    ["no version", { questsDone: [] }],
  ])("corrupt for %s, falling back to defaults", (_name, value) => {
    const save = new QuestSave(seeded(value));
    expect(save.status).toBe("corrupt");
    expect(save.value).toEqual(defaultSave());
  });

  it("repairs bad fields individually without losing the rest", () => {
    const save = new QuestSave(
      seeded({
        ...defaultSave(),
        questsDone: [QID],
        sparks: "oops",
        settings: { quality: "ultra" },
      }),
    );
    expect(save.status).toBe("loaded");
    expect(save.value.questsDone).toEqual([QID]);
    expect(save.value.sparks).toEqual([]);
    expect(save.value.settings.quality).toBe("auto");
  });

  it("never throws when storage throws, or when there is no storage", () => {
    const save = new QuestSave(throwing);
    expect(save.status).toBe("none");
    expect(save.update({ sparks: ["a"] })).toBe(false);
    expect(save.value.sparks).toEqual(["a"]);
    expect(() => save.startFresh()).not.toThrow();
    expect(save.value).toEqual(defaultSave());
    const bare = new QuestSave(undefined);
    expect(bare.update({ sparks: ["a"] })).toBe(false);
  });

  it("update writes under the key and startFresh clears it", () => {
    const storage = new MemoryStorage();
    const save = new QuestSave(storage);
    expect(save.update({ sparks: ["a"] })).toBe(true);
    expect(JSON.parse(storage.map.get(SAVE_KEY) ?? "{}")).toMatchObject({
      version: 1,
      sparks: ["a"],
    });
    save.startFresh();
    expect(storage.map.has(SAVE_KEY)).toBe(false);
    expect(save.value).toEqual(defaultSave());
    expect(save.status).toBe("none");
  });
});

describe("attachQuestSave", () => {
  it("resumes mid-quest at the same step and autosaves on events", () => {
    const storage = new MemoryStorage();
    const first = makeEngine().engine;
    const session1 = attachQuestSave(first, new QuestSave(storage));
    expect(session1.resumed).toBe(false);
    first.start(QID);
    first.advance(QID);
    first.choose(QID, ["menu", "story"]);
    expect(JSON.parse(storage.map.get(SAVE_KEY) ?? "{}")).toMatchObject({
      inProgress: { [QID]: 2 },
      choices: { [QID]: ["menu", "story"] },
    });

    // "Reload": new engine and new QuestSave over the same storage.
    const second = makeEngine().engine;
    const session2 = attachQuestSave(second, new QuestSave(storage));
    expect(session2.resumed).toBe(true);
    expect(session2.status).toBe("loaded");
    expect(second.view(QID)).toMatchObject({
      status: "in-progress",
      stepIndex: 2,
      stepType: "result",
    });
    expect(second.snapshot().choices[QID]).toEqual(["menu", "story"]);

    second.advance(QID);
    second.advance(QID);
    const saved = JSON.parse(storage.map.get(SAVE_KEY) ?? "{}");
    expect(saved.questsDone).toEqual([QID]);
    expect(saved.badges).toEqual(["open-sign"]);
    expect(saved.inProgress).toEqual({});
  });

  it("dispose stops autosaving", () => {
    const storage = new MemoryStorage();
    const { engine } = makeEngine();
    const session = attachQuestSave(engine, new QuestSave(storage));
    session.dispose();
    engine.start(QID);
    expect(storage.map.has(SAVE_KEY)).toBe(false);
  });

  it("startFresh clears the save and the engine", () => {
    const storage = new MemoryStorage();
    const { engine } = makeEngine();
    const session = attachQuestSave(engine, new QuestSave(storage));
    engine.start(QID);
    session.startFresh();
    expect(storage.map.has(SAVE_KEY)).toBe(false);
    expect(engine.snapshot()).toEqual({ questsDone: [], choices: {}, inProgress: {} });
    expect(engine.status(QID)).toBe("not-started");
  });

  it("starts clean from a corrupt save and reports it", () => {
    const { engine } = makeEngine();
    const session = attachQuestSave(engine, new QuestSave(seeded("{bad")));
    expect(session.status).toBe("corrupt");
    expect(session.resumed).toBe(false);
    expect(engine.snapshot().inProgress).toEqual({});
  });

  it("keeps working when storage throws", () => {
    const { engine } = makeEngine();
    const session = attachQuestSave(engine, new QuestSave(throwing));
    expect(() => engine.start(QID)).not.toThrow();
    expect(session.resumed).toBe(false);
    expect(engine.status(QID)).toBe("in-progress");
  });
});

describe("QuestEngine.restore hardening", () => {
  const engineWith = (saved: Parameters<QuestEngine["restore"]>[0]) => {
    const { engine } = makeEngine();
    engine.restore(saved);
    return engine;
  };

  it("drops unknown quest ids and duplicates", () => {
    const e = engineWith({
      questsDone: ["ghost", QID, QID, 5 as unknown as string],
      inProgress: { ghost: 1 },
    });
    expect(e.snapshot()).toEqual({ questsDone: [QID], choices: {}, inProgress: {} });
  });

  it("rolls back to the build step when the saved answer is missing or invalid", () => {
    const missing = engineWith({ inProgress: { [QID]: 3 } });
    expect(missing.view(QID)).toMatchObject({ stepIndex: 1, stepType: "build" });
    const invalid = engineWith({ inProgress: { [QID]: 2 }, choices: { [QID]: ["menu", "ghost"] } });
    expect(invalid.view(QID)).toMatchObject({ stepIndex: 1, stepType: "build" });
    expect(invalid.snapshot().choices).toEqual({});
    const wrongCount = engineWith({ inProgress: { [QID]: 2 }, choices: { [QID]: ["menu"] } });
    expect(wrongCount.view(QID)?.stepIndex).toBe(1);
  });

  it("keeps a valid answer and ignores out-of-range or non-integer steps", () => {
    const ok = engineWith({ inProgress: { [QID]: 3 }, choices: { [QID]: ["menu", "story"] } });
    expect(ok.view(QID)).toMatchObject({ stepIndex: 3, stepType: "reward" });
    expect(engineWith({ inProgress: { [QID]: 99 } }).status(QID)).toBe("not-started");
    expect(engineWith({ inProgress: { [QID]: -1 } }).status(QID)).toBe("not-started");
    expect(engineWith({ inProgress: { [QID]: 1.5 } }).status(QID)).toBe("not-started");
  });

  it("a done quest is not also in progress; garbage input is ignored", () => {
    const e = engineWith({ questsDone: [QID], inProgress: { [QID]: 1 } });
    expect(e.status(QID)).toBe("done");
    expect(e.snapshot().inProgress).toEqual({});
    expect(() => engineWith(null)).not.toThrow();
    expect(() =>
      engineWith({ questsDone: "x", choices: [], inProgress: 3 } as never),
    ).not.toThrow();
  });
});
