// Copies the latin WOFF2 files we ship from node_modules (Fontsource; OFL 1.1, Yellowtail Apache 2.0) into public/fonts.
// Run manually with `pnpm fonts:copy`; the output is committed so runtime never needs node_modules.
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const nm = "node_modules";
const out = "public/fonts";
const families = [
  { dir: "jost", pkg: "@fontsource-variable/jost", files: ["jost-latin-wght-normal.woff2"] },
  {
    dir: "dm-sans",
    pkg: "@fontsource-variable/dm-sans",
    files: ["dm-sans-latin-wght-normal.woff2"],
  },
  {
    dir: "yellowtail",
    pkg: "@fontsource/yellowtail",
    files: ["yellowtail-latin-400-normal.woff2"],
    licence: "LICENSE.txt",
  },
  {
    dir: "ibm-plex-mono",
    pkg: "@fontsource/ibm-plex-mono",
    files: ["ibm-plex-mono-latin-400-normal.woff2", "ibm-plex-mono-latin-500-normal.woff2"],
  },
];

for (const f of families) {
  const dest = join(out, f.dir);
  mkdirSync(dest, { recursive: true });
  for (const file of f.files) copyFileSync(join(nm, f.pkg, "files", file), join(dest, file));
  copyFileSync(join(nm, f.pkg, "LICENSE"), join(dest, f.licence ?? "OFL.txt"));
}
