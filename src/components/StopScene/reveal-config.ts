// Class names for the scroll reveals on a stop (E4-S03). Scene art reveals first, then the text.
export type StopSceneName = "enquiries" | "order" | "chat" | "handbook";

const ALIASES: Record<string, StopSceneName> = {
  website: "enquiries",
  app: "order",
  agent: "chat",
  llm: "handbook",
};

export function resolveScene(scene: string): StopSceneName {
  return (ALIASES[scene] ?? scene) as StopSceneName;
}

export function revealClassesFor(_scene: StopSceneName | "website" | "app" | "agent" | "llm"): {
  art: string[];
  text: string[];
} {
  return { art: ["reveal", "reveal--art"], text: ["reveal", "reveal--text"] };
}
