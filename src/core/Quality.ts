export type QualityPreset = "low" | "medium" | "high";

export interface QualitySettings {
  pixelRatio: number;
  shadows: boolean;
  postProcessing: boolean;
  particleMultiplier: number;
  ssaoSamples: number;
}

export const QUALITY_PRESETS: Record<QualityPreset, QualitySettings> = {
  low: {
    pixelRatio: 1,
    shadows: false,
    postProcessing: false,
    particleMultiplier: 0.5,
    ssaoSamples: 5,
  },
  medium: {
    pixelRatio: 1.5,
    shadows: true,
    postProcessing: true,
    particleMultiplier: 0.75,
    ssaoSamples: 6,
  },
  high: {
    pixelRatio: 2,
    shadows: true,
    postProcessing: true,
    particleMultiplier: 1,
    ssaoSamples: 8,
  },
};

export function detectQuality(): QualityPreset {
  if (typeof navigator === "undefined") return "medium";

  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency || 2;
  const area = window.screen?.width * window.screen?.height || 0;

  if ((memory && memory <= 4) || cores <= 4 || area <= 921600) return "low";
  if (memory && memory >= 8 && cores >= 8) return "high";
  return "medium";
}

export function resolveQuality(requested: "auto" | QualityPreset = "auto"): QualityPreset {
  return requested === "auto" ? detectQuality() : requested;
}
