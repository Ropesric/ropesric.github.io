import { defineConfig } from "@playwright/test";

const widths = [
  { width: 390, height: 844 },
  { width: 834, height: 1112 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];
const themes = [
  { name: "day", colorScheme: "light" as const },
  { name: "night", colorScheme: "dark" as const },
];

export default defineConfig({
  testDir: "tests/e2e",
  reporter: "line",
  use: { baseURL: "http://localhost:4321" },
  projects: widths.flatMap(({ width, height }) =>
    themes.map(({ name, colorScheme }) => ({
      name: `chromium-${width}-${name}`,
      use: {
        browserName: "chromium" as const,
        viewport: { width, height },
        colorScheme,
      },
    })),
  ),
  webServer: {
    command: "pnpm preview --port 4321 --host localhost --ignore-lock",
    url: "http://localhost:4321",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
