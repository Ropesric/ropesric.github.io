import type { QualityPreset } from "./Quality";

export type StoreQuality = "auto" | QualityPreset;

export interface StoreData {
  seed: number;
  visits: number;
  quality: StoreQuality;
  muted: boolean;
  missionState: Record<string, string>;
  dialogueSeen: Record<string, number>;
}

export type StoreUpdater = Partial<StoreData> | ((current: StoreData) => Partial<StoreData>);

const STORAGE_KEY = "ropesric:store:v1";

export function createRandomSeed(): number {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const values = new Uint32Array(1);
    crypto.getRandomValues(values);
    return values[0] >>> 0;
  }
  return (Date.now() ^ (Date.now() >>> 11)) >>> 0;
}

export class Store {
  private readonly storage: Storage | undefined;
  private data: StoreData;

  constructor(storage?: Storage, initialSeed = createRandomSeed()) {
    if (storage) {
      this.storage = storage;
    } else if (typeof window !== "undefined") {
      try {
        this.storage = window.localStorage;
      } catch (error) {
        console.warn("LocalStorage is unavailable; game state will remain in memory.", error);
        this.storage = undefined;
      }
    } else {
      this.storage = undefined;
    }
    this.data = this.load(initialSeed);
  }

  get value(): Readonly<StoreData> {
    return this.data;
  }

  update(updater: StoreUpdater): StoreData {
    const patch = typeof updater === "function" ? updater(this.data) : updater;
    this.data = { ...this.data, ...patch };
    this.save();
    return this.data;
  }

  save(): boolean {
    if (!this.storage) return false;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      return true;
    } catch (error) {
      console.warn("Could not save Ropesric game state.", error);
      return false;
    }
  }

  reset(seed = createRandomSeed(), persist = true): StoreData {
    this.data = this.defaultData(seed);
    if (persist) this.save();
    return this.data;
  }

  private load(initialSeed: number): StoreData {
    if (!this.storage) return this.defaultData(initialSeed);
    try {
      const serialized = this.storage.getItem(STORAGE_KEY);
      if (!serialized) return this.defaultData(initialSeed);
      const parsed = JSON.parse(serialized) as Partial<StoreData>;
      return this.mergeData(parsed, initialSeed);
    } catch (error) {
      console.warn("Could not read Ropesric game state; using defaults.", error);
      return this.defaultData(initialSeed);
    }
  }

  private mergeData(parsed: Partial<StoreData>, initialSeed: number): StoreData {
    const defaults = this.defaultData(initialSeed);
    return {
      seed: typeof parsed.seed === "number" ? parsed.seed : defaults.seed,
      visits: typeof parsed.visits === "number" ? parsed.visits : defaults.visits,
      quality:
        parsed.quality === "low" ||
        parsed.quality === "medium" ||
        parsed.quality === "high" ||
        parsed.quality === "auto"
          ? parsed.quality
          : defaults.quality,
      muted: typeof parsed.muted === "boolean" ? parsed.muted : defaults.muted,
      missionState:
        parsed.missionState && typeof parsed.missionState === "object"
          ? parsed.missionState
          : defaults.missionState,
      dialogueSeen:
        parsed.dialogueSeen && typeof parsed.dialogueSeen === "object"
          ? parsed.dialogueSeen
          : defaults.dialogueSeen,
    };
  }

  private defaultData(seed: number): StoreData {
    return {
      seed,
      visits: 0,
      quality: "auto",
      muted: false,
      missionState: {},
      dialogueSeen: {},
    };
  }
}
