import { cpSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const sourceDirectory = "js";
const outputDirectory = join("dist", sourceDirectory);
const sceneBuildFiles = new Set(["explore-intro.js", "explore-intro.bundle.js"]);

mkdirSync(outputDirectory, { recursive: true });

for (const file of readdirSync(sourceDirectory)) {
  if (file.endsWith(".js") && !sceneBuildFiles.has(file)) {
    cpSync(join(sourceDirectory, file), join(outputDirectory, file));
  }
}
