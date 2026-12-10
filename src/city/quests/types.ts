import type { Events } from "../core/Events";
import type { EngineStepType, QuestStep } from "./schema.ts";

export type QuestStatus = "not-started" | "in-progress" | "done";

export type QuestErrorCode =
  | "unknown-quest"
  | "already-done"
  | "already-started"
  | "not-started"
  | "wrong-step"
  | "invalid-choice";

export type QuestResult = { ok: true } | { ok: false; code: QuestErrorCode; message: string };

/** The part of the game state the engine owns. Persisted by QuestSave. */
export interface QuestProgress {
  /** Quest ids in completion order. */
  questsDone: string[];
  /** Build-step picks per quest id. */
  choices: Record<string, string[]>;
  /** Quest id to the index of its current step (steps.length is the reward step). */
  inProgress: Record<string, number>;
}

export interface QuestView {
  questId: string;
  status: QuestStatus;
  /** Index of the current step; the reward step has index steps.length. -1 when not in progress. */
  stepIndex: number;
  stepType: EngineStepType | null;
  /** The current step's data, or null at the reward step and outside a quest. */
  step: QuestStep | null;
  /** Number of steps including the reward step. */
  total: number;
  /** Goal gradient: 0 when not started, stepIndex / total while playing, 1 when done. */
  progress: number;
}

export type QuestEventMap = {
  "quest:started": { questId: string };
  "quest:step": {
    questId: string;
    stepIndex: number;
    stepType: EngineStepType;
    total: number;
    progress: number;
  };
  "quest:completed": { questId: string; badge: string };
  "quest:badge": {
    questId: string;
    badge: string;
    title: string;
    badgesEarned: number;
    badgesTotal: number;
    /** True once every quest badge is earned. */
    finaleUnlocked: boolean;
  };
};

export type QuestEvents = Events<QuestEventMap>;
