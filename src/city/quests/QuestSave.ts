// Persistence for quest progress and the other city state, in localStorage under
// "ropesric.city.v1". Reading never throws: missing, corrupt, old or tampered data falls back
// to defaults (per field where possible) so a visitor is never locked out of the city.
import { z } from "astro/zod";
import type { QuestEngine } from "./QuestEngine";
import type { QuestProgress } from "./types";

export const SAVE_KEY = "ropesric.city.v1";
export const SAVE_VERSION = 1;

const settingsSchema = z.object({
  quality: z.enum(["auto", "low", "medium", "high"]).catch("auto"),
  muted: z.boolean().catch(false),
});

const positionSchema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
});

const saveSchema = z.object({
  version: z.literal(SAVE_VERSION),
  questsDone: z.array(z.string()).catch([]),
  choices: z.record(z.string(), z.array(z.string())).catch({}),
  /** Derived from questsDone by the engine; stored for readers that don't load quest data. */
  badges: z.array(z.string()).catch([]),
  /** Quest id to current step index, so a reload resumes at the same step. */
  inProgress: z.record(z.string(), z.number().int().min(0)).catch({}),
  /** Ids of collected "spark" stars. */
  sparks: z.array(z.string()).catch([]),
  lastPosition: positionSchema.nullable().catch(null),
  settings: settingsSchema.catch({ quality: "auto", muted: false }),
});

export type QuestSaveData = z.infer<typeof saveSchema>;
/** none: nothing saved yet. loaded: a valid save. corrupt: unreadable or old; defaults are used. */
export type SaveStatus = "none" | "loaded" | "corrupt";

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function defaultSave(): QuestSaveData {
  return {
    version: SAVE_VERSION,
    questsDone: [],
    choices: {},
    badges: [],
    inProgress: {},
    sparks: [],
    lastPosition: null,
    settings: { quality: "auto", muted: false },
  };
}

function resolveStorage(): StorageLike | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export class QuestSave {
  private readonly storage: StorageLike | undefined;
  private data: QuestSaveData = defaultSave();
  private loadStatus: SaveStatus = "none";

  constructor(storage: StorageLike | undefined = resolveStorage()) {
    this.storage = storage;
    this.read();
  }

  get value(): Readonly<QuestSaveData> {
    return this.data;
  }

  /** Outcome of the last read. The UI can say "Your old save couldn't be read" when corrupt. */
  get status(): SaveStatus {
    return this.loadStatus;
  }

  /** Merge a patch into the save and write it. Returns false if storage is unavailable or full. */
  update(patch: Partial<Omit<QuestSaveData, "version">>): boolean {
    this.data = { ...this.data, ...patch };
    return this.write();
  }

  /** "Start fresh": delete the save and return to defaults. */
  startFresh(): void {
    this.data = defaultSave();
    this.loadStatus = "none";
    try {
      this.storage?.removeItem(SAVE_KEY);
    } catch {
      // Storage unavailable: the in-memory state is already reset.
    }
  }

  private read(): void {
    let serialized: string | null;
    try {
      serialized = this.storage?.getItem(SAVE_KEY) ?? null;
    } catch {
      return;
    }
    if (serialized === null) return;
    try {
      const result = saveSchema.safeParse(JSON.parse(serialized));
      if (result.success) {
        this.data = result.data;
        this.loadStatus = "loaded";
        return;
      }
    } catch {
      // Invalid JSON: handled below.
    }
    this.data = defaultSave();
    this.loadStatus = "corrupt";
  }

  private write(): boolean {
    if (!this.storage) return false;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }
}

export interface QuestSession {
  /** True when saved progress was loaded into the engine. */
  readonly resumed: boolean;
  readonly status: SaveStatus;
  /** Clear the save and the engine's progress. */
  startFresh(): void;
  /** Stop autosaving. */
  dispose(): void;
}

/** Load the save into the engine (resume) and write it again after every quest event. */
export function attachQuestSave(engine: QuestEngine, save: QuestSave): QuestSession {
  const saved = save.value;
  const progress: QuestProgress = {
    questsDone: saved.questsDone,
    choices: saved.choices,
    inProgress: saved.inProgress,
  };
  engine.restore(progress);
  const resumed = engine.snapshot().questsDone.length > 0 || engine.inProgressIds().length > 0;

  const persist = (): void => {
    const snapshot = engine.snapshot();
    save.update({ ...snapshot, badges: engine.badges });
  };
  const off = [
    engine.events.on("quest:started", persist),
    engine.events.on("quest:step", persist),
    engine.events.on("quest:completed", persist),
  ];
  if (resumed) persist();

  return {
    resumed,
    status: save.status,
    startFresh(): void {
      save.startFresh();
      engine.reset();
    },
    dispose(): void {
      off.forEach((unsubscribe) => unsubscribe());
    },
  };
}
