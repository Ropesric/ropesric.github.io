// Browser/Vite loader: bundles quest YAML as raw text and validates it with parseQuestCatalog.
// Adding a quest means adding one data/*.quest.yaml file; no code changes.
import citizensRaw from "./data/citizens.yaml?raw";
import { parseQuestCatalog } from "./parse.ts";
import type { QuestCatalog, QuestSource } from "./parse.ts";

const questFiles = import.meta.glob<string>("./data/*.quest.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
});

let cached: QuestCatalog | undefined;

/** Load and validate every quest. Throws QuestValidationError if any file is broken. */
export function loadQuestCatalog(): QuestCatalog {
  if (!cached) {
    const sources: QuestSource[] = Object.entries(questFiles).map(([file, source]) => ({
      file,
      source,
    }));
    cached = parseQuestCatalog({ file: "./data/citizens.yaml", source: citizensRaw }, sources);
  }
  return cached;
}
