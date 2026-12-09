import { describe, expect, it } from "vitest";
import { Store } from "./Store";

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.values.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

describe("Store", () => {
  it("saves and restores typed game state", () => {
    const storage = new MemoryStorage();
    const first = new Store(storage, 1234);

    first.update((current) => ({
      visits: current.visits + 1,
      muted: true,
      quality: "high",
      missionState: { m01: "active" },
    }));

    const restored = new Store(storage, 9999);
    expect(restored.value.seed).toBe(1234);
    expect(restored.value.visits).toBe(1);
    expect(restored.value.muted).toBe(true);
    expect(restored.value.quality).toBe("high");
    expect(restored.value.missionState.m01).toBe("active");
  });

  it("resets state with a new seed", () => {
    const store = new Store(new MemoryStorage(), 55);
    store.update({ visits: 3, muted: true });
    store.reset(77);
    expect(store.value.seed).toBe(77);
    expect(store.value.visits).toBe(0);
    expect(store.value.muted).toBe(false);
  });
});
