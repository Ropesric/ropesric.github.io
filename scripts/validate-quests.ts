// Build gate: validates every quest YAML and cross-checks ids. Exits 1 on any problem.
// Usage: node scripts/validate-quests.ts [dir]   (default: src/city/quests/data)
// Runs on Node's built-in TypeScript support, so no extra dependency is needed.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { QuestValidationError, parseQuestCatalog } from "../src/city/quests/parse.ts";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dir = resolve(process.argv[2] ?? join(root, "src/city/quests/data"));

function fail(lines: string[]): never {
  console.error(`validate-quests: FAILED\n${lines.map((line) => `  - ${line}`).join("\n")}`);
  process.exit(1);
}

if (!existsSync(dir)) fail([`directory not found: ${dir}`]);

const names = readdirSync(dir).sort();
const citizensPath = join(dir, "citizens.yaml");
if (!existsSync(citizensPath)) fail([`${citizensPath}: missing citizens.yaml`]);

const questFiles = names.filter((name) => name.endsWith(".quest.yaml"));
const quests = questFiles.map((name) => ({
  file: join(dir, name),
  source: readFileSync(join(dir, name), "utf8"),
}));

try {
  const catalog = parseQuestCatalog(
    { file: citizensPath, source: readFileSync(citizensPath, "utf8") },
    quests,
  );
  console.log(
    `validate-quests: OK (${catalog.quests.length} quest${catalog.quests.length === 1 ? "" : "s"}, ${catalog.citizens.length} citizens)`,
  );
} catch (error) {
  if (error instanceof QuestValidationError) fail([...error.issues]);
  throw error;
}
