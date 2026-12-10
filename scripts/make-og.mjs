/* global process, Buffer, console */
// Generates the static 1200x630 OG images in public/og/ from site.yaml (run once, commit the PNGs).
// Usage: node scripts/make-og.mjs
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { parse } from "yaml";

const root = process.cwd();
const site = parse(readFileSync(join(root, "src/content/site.yaml"), "utf8"));
const tokens = readFileSync(join(root, "src/styles/tokens.css"), "utf8");

// Day-theme token values, read from tokens.css so colours are not retyped here.
const token = (name) => {
  const m = tokens.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`token --${name} not found in tokens.css`);
  return m[1];
};
const color = {
  sky1: token("sky-1"),
  sky2: token("sky-2"),
  sky3: token("sky-3"),
  ink: token("ink"),
  accent: token("accent"),
  accent2: token("accent-2"),
  onAccent: token("on-accent"),
};

const W = 1200;
const H = 630;
const escapeXml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function wrap(text, max) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && (line + " " + word).length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

function svgFor(heading) {
  const lines = wrap(heading, 22);
  const size = 96;
  const startY = 330 - ((lines.length - 1) * size * 1.1) / 2;
  const text = lines
    .map((l, i) => `<tspan x="96" y="${startY + i * size * 1.1}">${escapeXml(l)}</tspan>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${color.sky1}"/>
      <stop offset="0.4" stop-color="${color.sky2}"/>
      <stop offset="1" stop-color="${color.sky3}"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <circle cx="1010" cy="170" r="150" fill="${color.accent2}" opacity="0.35"/>
  <circle cx="1010" cy="170" r="90" fill="${color.accent}" opacity="0.5"/>
  <path d="M0 560 C 260 480 480 600 720 540 S 1040 470 1200 520 V630 H0 Z" fill="${color.ink}" opacity="0.9"/>
  <rect x="96" y="96" width="72" height="10" rx="5" fill="${color.accent}"/>
  <text font-family="DejaVu Sans, Helvetica, Arial, sans-serif" font-weight="700" font-size="${size}" fill="${color.ink}">${text}</text>
  <text x="96" y="${H - 40}" font-family="DejaVu Sans, Helvetica, Arial, sans-serif" font-weight="700" font-size="36" fill="${color.onAccent}">${escapeXml(site.brand)}</text>
</svg>`;
}

mkdirSync(join(root, "public/og"), { recursive: true });
for (const key of ["home", "services", "howWeWork", "why", "city"]) {
  const page = site.pages[key];
  const out = join(root, "public", page.ogImage);
  await sharp(Buffer.from(svgFor(page.heading)))
    .png()
    .toFile(out);
  console.log(`wrote ${page.ogImage}`);
}
