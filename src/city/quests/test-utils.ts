// Shared test support for the quest specs: a real engine over the shipped YAML, with an event log.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Events } from "../core/Events";
import { QuestEngine } from "./QuestEngine";
import { parseQuestCatalog } from "./parse.ts";
import type { QuestEventMap } from "./types";

const read = (name: string) => readFileSync(resolve(__dirname, "data", name), "utf8");

export function makeEngine() {
  const catalog = parseQuestCatalog({ file: "citizens.yaml", source: read("citizens.yaml") }, [
    { file: "q1.quest.yaml", source: read("q1-get-found.quest.yaml") },
  ]);
  const events = new Events<QuestEventMap>();
  const log: { name: string; payload: unknown }[] = [];
  for (const name of ["quest:started", "quest:step", "quest:completed", "quest:badge"] as const) {
    events.on(name, (payload) => log.push({ name, payload }));
  }
  return { engine: new QuestEngine(catalog, events), log };
}
