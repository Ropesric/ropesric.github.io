// Typed finite-state machine for quests. Pure logic: no DOM, no three.js, no randomness.
// Per quest the order is fixed: dialog > build > rule > result > reward. It can't be skipped
// or repeated: `start` enters step 0, `advance` and `choose` move one step forward, and the
// reward step is claimed with `advance`. Transitions are synchronous.
import { Events } from "../core/Events";
import type { QuestCatalog } from "./parse.ts";
import type { BuildStep, EngineStepType, Quest } from "./schema.ts";
import type {
  QuestErrorCode,
  QuestEventMap,
  QuestEvents,
  QuestProgress,
  QuestResult,
  QuestStatus,
  QuestView,
} from "./types";

const OK: QuestResult = { ok: true };

function fail(code: QuestErrorCode, message: string): QuestResult {
  return { ok: false, code, message };
}

export function emptyProgress(): QuestProgress {
  return { questsDone: [], choices: {}, inProgress: {} };
}

export class QuestEngine {
  readonly events: QuestEvents;
  private readonly catalog: QuestCatalog;
  private progress: QuestProgress = emptyProgress();

  constructor(catalog: QuestCatalog, events: QuestEvents = new Events<QuestEventMap>()) {
    this.catalog = catalog;
    this.events = events;
  }

  get quests(): readonly Quest[] {
    return this.catalog.quests;
  }

  /** Badge ids earned so far, in completion order. */
  get badges(): string[] {
    return this.progress.questsDone.flatMap((id) => {
      const quest = this.catalog.questById(id);
      return quest ? [quest.reward.badge] : [];
    });
  }

  /** True once every quest has been completed (every badge earned). */
  get finaleUnlocked(): boolean {
    return (
      this.catalog.quests.length > 0 && this.catalog.quests.every((quest) => this.isDone(quest.id))
    );
  }

  status(questId: string): QuestStatus {
    if (this.isDone(questId)) return "done";
    return questId in this.progress.inProgress ? "in-progress" : "not-started";
  }

  /** Ids of unfinished quests that were started (Zeigarnik: keep them visible and resumable). */
  inProgressIds(): string[] {
    return Object.keys(this.progress.inProgress);
  }

  view(questId: string): QuestView | undefined {
    const quest = this.catalog.questById(questId);
    if (!quest) return undefined;
    const total = quest.steps.length + 1;
    const status = this.status(questId);
    const stepIndex = status === "in-progress" ? this.progress.inProgress[questId] : -1;
    const step = stepIndex >= 0 ? (quest.steps[stepIndex] ?? null) : null;
    const stepType: EngineStepType | null =
      stepIndex < 0 ? null : stepIndex === quest.steps.length ? "reward" : (step?.type ?? null);
    const progress = status === "done" ? 1 : status === "in-progress" ? stepIndex / total : 0;
    return { questId, status, stepIndex, stepType, step, total, progress };
  }

  start(questId: string): QuestResult {
    const quest = this.catalog.questById(questId);
    if (!quest) return fail("unknown-quest", `Unknown quest "${questId}".`);
    if (this.isDone(questId)) return fail("already-done", `Quest "${questId}" is already done.`);
    if (questId in this.progress.inProgress) {
      return fail("already-started", `Quest "${questId}" is already in progress.`);
    }
    this.progress.inProgress[questId] = 0;
    this.events.emit("quest:started", { questId });
    this.emitStep(quest, 0);
    return OK;
  }

  /**
   * Move past a dialog, rule or result step, or claim the reward at the last step.
   * Build steps need `choose`.
   */
  advance(questId: string): QuestResult {
    const located = this.locate(questId);
    if ("ok" in located) return located;
    const { quest, index } = located;
    if (index === quest.steps.length) return this.complete(quest);
    const step = quest.steps[index];
    if (step.type === "build") {
      return fail("wrong-step", `Quest "${questId}" is at its build step; call choose().`);
    }
    this.moveTo(quest, index + 1);
    return OK;
  }

  /** Answer the build step with exactly `pick` distinct, known choice ids. */
  choose(questId: string, choiceIds: readonly string[]): QuestResult {
    const located = this.locate(questId);
    if ("ok" in located) return located;
    const { quest, index } = located;
    const step = quest.steps[index];
    if (step?.type !== "build") {
      const here = index === quest.steps.length ? "reward" : (step?.type ?? "unknown");
      return fail("wrong-step", `Quest "${questId}" is at its ${here} step, not build.`);
    }
    const problem = checkChoices(step, choiceIds);
    if (problem) return fail("invalid-choice", problem);
    this.progress.choices[questId] = [...choiceIds];
    this.moveTo(quest, index + 1);
    return OK;
  }

  /** A plain copy of the state to persist. */
  snapshot(): QuestProgress {
    return {
      questsDone: [...this.progress.questsDone],
      choices: Object.fromEntries(
        Object.entries(this.progress.choices).map(([id, picks]) => [id, [...picks]]),
      ),
      inProgress: { ...this.progress.inProgress },
    };
  }

  /**
   * Load saved state. Never throws and emits no events. Anything that doesn't match the
   * current quest data (renamed quests, bad step numbers, a missing build answer) is dropped
   * or rolled back so the visitor can never be stuck mid-quest.
   */
  restore(saved: Partial<QuestProgress> | null | undefined): void {
    const next = emptyProgress();
    const done = Array.isArray(saved?.questsDone) ? saved.questsDone : [];
    for (const id of done) {
      if (typeof id === "string" && this.catalog.questById(id) && !next.questsDone.includes(id)) {
        next.questsDone.push(id);
      }
    }
    const rawChoices = isRecord(saved?.choices) ? saved.choices : {};
    for (const quest of this.catalog.quests) {
      const picks = rawChoices[quest.id];
      const build = buildOf(quest);
      if (Array.isArray(picks) && picks.every((pick) => typeof pick === "string") && build) {
        if (!checkChoices(build.step, picks as string[]))
          next.choices[quest.id] = picks as string[];
      }
    }
    const rawProgress = isRecord(saved?.inProgress) ? saved.inProgress : {};
    for (const quest of this.catalog.quests) {
      const index = rawProgress[quest.id];
      if (next.questsDone.includes(quest.id) || typeof index !== "number") continue;
      if (!Number.isInteger(index) || index < 0 || index > quest.steps.length) continue;
      const build = buildOf(quest);
      const answered = quest.id in next.choices;
      next.inProgress[quest.id] = build && index > build.index && !answered ? build.index : index;
    }
    this.progress = next;
  }

  /** "Start fresh": clear everything. Emits no events. */
  reset(): void {
    this.progress = emptyProgress();
  }

  private isDone(questId: string): boolean {
    return this.progress.questsDone.includes(questId);
  }

  private locate(questId: string): { quest: Quest; index: number } | QuestResult {
    const quest = this.catalog.questById(questId);
    if (!quest) return fail("unknown-quest", `Unknown quest "${questId}".`);
    if (this.isDone(questId)) return fail("already-done", `Quest "${questId}" is already done.`);
    const index = this.progress.inProgress[questId];
    if (index === undefined) return fail("not-started", `Quest "${questId}" has not been started.`);
    return { quest, index };
  }

  private moveTo(quest: Quest, index: number): void {
    this.progress.inProgress[quest.id] = index;
    this.emitStep(quest, index);
  }

  private emitStep(quest: Quest, index: number): void {
    const total = quest.steps.length + 1;
    const stepType: EngineStepType =
      index === quest.steps.length ? "reward" : quest.steps[index].type;
    this.events.emit("quest:step", {
      questId: quest.id,
      stepIndex: index,
      stepType,
      total,
      progress: index / total,
    });
  }

  private complete(quest: Quest): QuestResult {
    delete this.progress.inProgress[quest.id];
    this.progress.questsDone.push(quest.id);
    const badge = quest.reward.badge;
    this.events.emit("quest:completed", { questId: quest.id, badge });
    this.events.emit("quest:badge", {
      questId: quest.id,
      badge,
      title: quest.reward.title,
      badgesEarned: this.progress.questsDone.length,
      badgesTotal: this.catalog.quests.length,
      finaleUnlocked: this.finaleUnlocked,
    });
    return OK;
  }
}

function buildOf(quest: Quest): { step: BuildStep; index: number } | undefined {
  const index = quest.steps.findIndex((step) => step.type === "build");
  const step = quest.steps[index];
  return step?.type === "build" ? { step, index } : undefined;
}

function checkChoices(step: BuildStep, ids: readonly string[]): string | undefined {
  if (ids.length !== step.pick)
    return `Pick exactly ${step.pick} choice${step.pick === 1 ? "" : "s"}, got ${ids.length}.`;
  if (new Set(ids).size !== ids.length) return "Each choice can only be picked once.";
  const known = new Set(step.choices.map((choice) => choice.id));
  const unknown = ids.find((id) => !known.has(id));
  return unknown === undefined ? undefined : `Unknown choice "${unknown}".`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
