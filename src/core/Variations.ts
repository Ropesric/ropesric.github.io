import { Rng } from "./Rng";

export type TimeOfDay =
  "sunrise" | "morning" | "golden-hour" | "sunset" | "blue-hour" | "neon-night";

export type Weather = "clear" | "light-rain" | "fog" | "overcast";
export type IntroLivery = "coral" | "blue" | "sunset";
export type AerialRail = "bridge-first" | "skyline-first";
export type RobotPersonality = "cheerful" | "formal" | "sarcastic";
export type TrafficDensity = "low" | "medium" | "high";

export interface VariationSnapshot {
  seed: number;
  timeOfDay: TimeOfDay;
  weather: Weather;
  introLivery: IntroLivery;
  aerialRail: AerialRail;
  flightThroughClouds: boolean;
  robotPersonality: RobotPersonality;
  pipOutfit: "coral" | "blue" | "gold";
  trafficDensity: TrafficDensity;
  specialVehicles: boolean;
  districts: ("downtown" | "harbour" | "tech-park" | "old-town")[];
}

export function seedFromParam(value: string | number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value >>> 0;
  const trimmed = String(value).trim();
  if (/^\d+$/.test(trimmed)) {
    const numeric = Number(trimmed);
    if (Number.isSafeInteger(numeric)) return numeric >>> 0;
  }
  return Rng.fromString(trimmed).seed;
}

export class Variations {
  readonly seed: number;

  constructor(
    seed: number,
    private readonly seen: Readonly<Record<string, number>> = {},
  ) {
    this.seed = seed >>> 0;
  }

  snapshot(): VariationSnapshot {
    const rng = new Rng(this.seed);
    const districts = this.shuffle(["downtown", "harbour", "tech-park", "old-town"] as const, rng);

    return {
      seed: this.seed,
      timeOfDay: rng.pick([
        "sunrise",
        "morning",
        "golden-hour",
        "sunset",
        "blue-hour",
        "neon-night",
      ] as const),
      weather: rng.pick(["clear", "light-rain", "fog", "overcast"] as const),
      introLivery: rng.pick(["coral", "blue", "sunset"] as const),
      aerialRail: rng.pick(["bridge-first", "skyline-first"] as const),
      flightThroughClouds: rng.chance(0.5),
      robotPersonality: rng.pick(["cheerful", "formal", "sarcastic"] as const),
      pipOutfit: rng.pick(["coral", "blue", "gold"] as const),
      trafficDensity: rng.pick(["low", "medium", "high"] as const),
      specialVehicles: rng.chance(0.35),
      districts,
    };
  }

  dialogueVariant(key: string, variants: readonly string[]): string {
    if (variants.length === 0) throw new Error(`Dialogue "${key}" has no variants.`);
    const seenCount = this.seen[key] ?? 0;
    const rng = Rng.fromString(`${this.seed}:${key}:${seenCount}`);
    return rng.pick(variants);
  }

  private shuffle<T>(values: readonly T[], rng: Rng): T[] {
    const result = [...values];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapIndex = rng.int(0, index);
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }
}
