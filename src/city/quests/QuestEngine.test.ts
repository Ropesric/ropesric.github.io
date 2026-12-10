import { beforeEach, describe, expect, it } from "vitest";
import type { QuestEngine } from "./QuestEngine";
import { makeEngine } from "./test-utils";

const QID = "q1-get-found";

describe("QuestEngine", () => {
  let engine: QuestEngine;
  let log: { name: string; payload: unknown }[];
  beforeEach(() => ({ engine, log } = makeEngine()));

  it("starts not-started with progress 0 and no finale", () => {
    expect(engine.status(QID)).toBe("not-started");
    expect(engine.view(QID)).toMatchObject({ status: "not-started", stepIndex: -1, progress: 0 });
    expect(engine.finaleUnlocked).toBe(false);
    expect(engine.badges).toEqual([]);
    expect(engine.view("nope")).toBeUndefined();
  });

  it("happy path emits started, steps, completed, badge with correct payloads", () => {
    expect(engine.start(QID)).toEqual({ ok: true });
    expect(engine.advance(QID)).toEqual({ ok: true }); // dialog -> build
    expect(engine.choose(QID, ["menu", "story"])).toEqual({ ok: true }); // build -> result
    expect(engine.advance(QID)).toEqual({ ok: true }); // result -> reward
    expect(engine.advance(QID)).toEqual({ ok: true }); // claim

    expect(log.map((e) => e.name)).toEqual([
      "quest:started",
      "quest:step",
      "quest:step",
      "quest:step",
      "quest:step",
      "quest:completed",
      "quest:badge",
    ]);
    expect(log[0].payload).toEqual({ questId: QID });
    const steps = log.filter((e) => e.name === "quest:step").map((e) => e.payload);
    expect(steps).toEqual([
      { questId: QID, stepIndex: 0, stepType: "dialog", total: 4, progress: 0 },
      { questId: QID, stepIndex: 1, stepType: "build", total: 4, progress: 0.25 },
      { questId: QID, stepIndex: 2, stepType: "result", total: 4, progress: 0.5 },
      { questId: QID, stepIndex: 3, stepType: "reward", total: 4, progress: 0.75 },
    ]);
    expect(log[5].payload).toEqual({ questId: QID, badge: "open-sign" });
    expect(log[6].payload).toEqual({
      questId: QID,
      badge: "open-sign",
      title: "Open Sign",
      badgesEarned: 1,
      badgesTotal: 1,
      finaleUnlocked: true,
    });
    expect(engine.status(QID)).toBe("done");
    expect(engine.badges).toEqual(["open-sign"]);
    expect(engine.finaleUnlocked).toBe(true);
    expect(engine.view(QID)).toMatchObject({ status: "done", progress: 1, stepType: null });
    expect(engine.inProgressIds()).toEqual([]);
  });

  it("view reports step type, step data and goal-gradient progress mid-quest", () => {
    engine.start(QID);
    expect(engine.view(QID)).toMatchObject({
      stepType: "dialog",
      step: { type: "dialog" },
      total: 4,
    });
    engine.advance(QID);
    const v = engine.view(QID);
    expect(v).toMatchObject({
      status: "in-progress",
      stepIndex: 1,
      stepType: "build",
      progress: 0.25,
    });
    expect(engine.inProgressIds()).toEqual([QID]);
    engine.choose(QID, ["menu", "story"]);
    engine.advance(QID);
    expect(engine.view(QID)).toMatchObject({ stepType: "reward", step: null, progress: 0.75 });
  });

  it("rejects illegal moves with a code and never throws", () => {
    expect(engine.advance(QID)).toMatchObject({ ok: false, code: "not-started" });
    expect(engine.choose(QID, ["menu", "story"])).toMatchObject({ ok: false, code: "not-started" });
    expect(engine.start("nope")).toMatchObject({ ok: false, code: "unknown-quest" });
    expect(engine.advance("nope")).toMatchObject({ ok: false, code: "unknown-quest" });
    expect(engine.choose("nope", [])).toMatchObject({ ok: false, code: "unknown-quest" });

    engine.start(QID);
    expect(engine.start(QID)).toMatchObject({ ok: false, code: "already-started" });
    expect(engine.choose(QID, ["menu", "story"])).toMatchObject({ ok: false, code: "wrong-step" });
    engine.advance(QID);
    expect(engine.advance(QID)).toMatchObject({ ok: false, code: "wrong-step" }); // build needs choose
    expect(engine.choose(QID, ["menu"])).toMatchObject({ ok: false, code: "invalid-choice" });
    expect(engine.choose(QID, ["menu", "menu"])).toMatchObject({
      ok: false,
      code: "invalid-choice",
    });
    expect(engine.choose(QID, ["menu", "ghost"])).toMatchObject({
      ok: false,
      code: "invalid-choice",
    });
    expect(engine.choose(QID, ["menu", "story", "hours-map"])).toMatchObject({
      ok: false,
      code: "invalid-choice",
    });
    expect(engine.view(QID)?.stepIndex).toBe(1);

    engine.choose(QID, ["menu", "story"]);
    expect(engine.choose(QID, ["menu", "story"])).toMatchObject({ ok: false, code: "wrong-step" });
    engine.advance(QID);
    engine.advance(QID);
    expect(engine.advance(QID)).toMatchObject({ ok: false, code: "already-done" });
    expect(engine.choose(QID, ["menu", "story"])).toMatchObject({
      ok: false,
      code: "already-done",
    });
    expect(engine.start(QID)).toMatchObject({ ok: false, code: "already-done" });
  });

  it("emits nothing for rejected moves", () => {
    engine.advance(QID);
    engine.start("nope");
    expect(log).toEqual([]);
  });

  it("snapshot is a copy; restore and reset emit no events", () => {
    engine.start(QID);
    engine.advance(QID);
    engine.choose(QID, ["menu", "story"]);
    const snap = engine.snapshot();
    expect(snap).toEqual({
      questsDone: [],
      choices: { [QID]: ["menu", "story"] },
      inProgress: { [QID]: 2 },
    });
    snap.choices[QID].push("x");
    snap.inProgress[QID] = 99;
    expect(engine.snapshot().inProgress[QID]).toBe(2);
    expect(engine.snapshot().choices[QID]).toEqual(["menu", "story"]);

    log.length = 0;
    engine.reset();
    engine.restore(snap);
    expect(log).toEqual([]);
    engine.reset();
    expect(engine.snapshot()).toEqual({ questsDone: [], choices: {}, inProgress: {} });
  });
});
