import { describe, expect, it } from "vitest";
import type { Quest } from "./schema.ts";
import { makeEngine } from "./test-utils";

/** Drive a quest end to end using only its YAML data (no quest-specific code). */
function playThrough(engineLike: ReturnType<typeof makeEngine>["engine"], quest: Quest) {
  expect(engineLike.start(quest.id)).toEqual({ ok: true });
  for (const step of quest.steps) {
    if (step.type === "build") {
      const picks = step.choices.slice(0, step.pick).map((c) => c.id);
      expect(engineLike.choose(quest.id, picks)).toEqual({ ok: true });
    } else {
      expect(engineLike.advance(quest.id)).toEqual({ ok: true });
    }
  }
  expect(engineLike.advance(quest.id)).toEqual({ ok: true }); // claim reward
}

describe("scripted full run of every shipped quest", () => {
  it("completes all quests, earns every badge, then unlocks the finale", () => {
    const { engine, log } = makeEngine();
    expect(engine.quests.length).toBeGreaterThan(0);
    for (const quest of engine.quests) {
      expect(engine.finaleUnlocked).toBe(false);
      playThrough(engine, quest);
      expect(engine.status(quest.id)).toBe("done");
    }
    expect(engine.finaleUnlocked).toBe(true);
    expect(engine.badges).toEqual(engine.quests.map((q) => q.reward.badge));

    const badges = log.filter((e) => e.name === "quest:badge");
    expect(badges).toHaveLength(engine.quests.length);
    expect(badges[badges.length - 1].payload).toMatchObject({
      badgesEarned: engine.quests.length,
      badgesTotal: engine.quests.length,
      finaleUnlocked: true,
    });
    const names = log.map((e) => e.name);
    expect(names.indexOf("quest:started")).toBe(0);
    expect(names.lastIndexOf("quest:badge")).toBe(names.length - 1);
  });
});
