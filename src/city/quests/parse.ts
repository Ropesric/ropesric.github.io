// Pure quest parsing and validation. Runs in the browser, in Vitest and in Node
// (scripts/validate-quests.ts), so it must stay free of DOM, three.js and import.meta.glob.
import { parse as parseYaml } from "yaml";
import { citizensSchema, questSchema } from "./schema.ts";
import type { Citizen, Quest } from "./schema.ts";

export interface QuestSource {
  /** File name or path, quoted in every error message. */
  file: string;
  source: string;
}

export interface QuestCatalog {
  quests: readonly Quest[];
  citizens: readonly Citizen[];
  questById(id: string): Quest | undefined;
}

export class QuestValidationError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(
      `Invalid quest data (${issues.length} problem${issues.length === 1 ? "" : "s"}):\n${issues.map((line) => `  - ${line}`).join("\n")}`,
    );
    this.name = "QuestValidationError";
    this.issues = issues;
  }
}

interface SchemaLike<T> {
  safeParse(
    value: unknown,
  ): { success: true; data: T } | { success: false; error: { issues: readonly ZodIssueLike[] } };
}

interface ZodIssueLike {
  path: readonly PropertyKey[];
  message: string;
}

function formatPath(path: readonly PropertyKey[]): string {
  return path.length === 0 ? "(root)" : path.map(String).join(".");
}

function parseOne<T>(entry: QuestSource, schema: SchemaLike<T>): { data?: T; issues: string[] } {
  let raw: unknown;
  try {
    raw = parseYaml(entry.source);
  } catch (error) {
    const reason = error instanceof Error ? error.message.split("\n")[0] : String(error);
    return { issues: [`${entry.file}: invalid YAML: ${reason}`] };
  }
  const result = schema.safeParse(raw);
  if (result.success) return { data: result.data, issues: [] };
  return {
    issues: result.error.issues.map(
      (issue) => `${entry.file}: ${formatPath(issue.path)}: ${issue.message}`,
    ),
  };
}

/** Parse and validate one quest. Throws QuestValidationError naming the file and field. */
export function parseQuestYaml(source: string, file = "quest.yaml"): Quest {
  const { data, issues } = parseOne({ file, source }, questSchema);
  if (!data) throw new QuestValidationError(issues);
  return data;
}

/** Parse the citizens list, the quest files, and cross-check ids between them. */
export function parseQuestCatalog(
  citizensSource: QuestSource,
  questSources: readonly QuestSource[],
): QuestCatalog {
  const issues: string[] = [];

  const citizensResult = parseOne(citizensSource, citizensSchema);
  issues.push(...citizensResult.issues);
  const citizens = citizensResult.data?.citizens ?? [];
  const citizenById = new Map<string, Citizen>();
  citizens.forEach((citizen, index) => {
    if (citizenById.has(citizen.id)) {
      issues.push(
        `${citizensSource.file}: citizens.${index}.id: duplicate citizen id "${citizen.id}"`,
      );
    }
    citizenById.set(citizen.id, citizen);
  });

  const quests: Quest[] = [];
  const fileById = new Map<string, string>();
  const fileByBadge = new Map<string, string>();
  const sorted = [...questSources].sort((a, b) => a.file.localeCompare(b.file));

  for (const entry of sorted) {
    const { data, issues: fileIssues } = parseOne(entry, questSchema);
    issues.push(...fileIssues);
    if (!data) continue;

    const duplicateId = fileById.get(data.id);
    if (duplicateId)
      issues.push(`${entry.file}: id: duplicate quest id "${data.id}" (also in ${duplicateId})`);
    fileById.set(data.id, entry.file);

    const duplicateBadge = fileByBadge.get(data.reward.badge);
    if (duplicateBadge) {
      issues.push(
        `${entry.file}: reward.badge: duplicate badge "${data.reward.badge}" (also in ${duplicateBadge})`,
      );
    }
    fileByBadge.set(data.reward.badge, entry.file);

    if (citizensResult.data) {
      const citizen = citizenById.get(data.npc);
      if (!citizen) {
        issues.push(
          `${entry.file}: npc: unknown npc id "${data.npc}" (not in ${citizensSource.file})`,
        );
      } else if (citizen.district !== data.district) {
        issues.push(
          `${entry.file}: district: "${data.district}" does not match ${citizen.id}'s district "${citizen.district}"`,
        );
      }
    }
    quests.push(data);
  }

  if (questSources.length === 0) issues.push("no quest files found");
  if (issues.length > 0) throw new QuestValidationError(issues);

  const byId = new Map(quests.map((quest) => [quest.id, quest] as const));
  return { quests, citizens, questById: (id) => byId.get(id) };
}
