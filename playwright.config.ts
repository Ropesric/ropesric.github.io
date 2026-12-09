// Ropesric Playwright config. Matrix: 4 widths x day/night on Chromium, plus iPhone WebKit and desktop Firefox smoke.
// The webServer serves an existing build: run `pnpm build` first (the gate and CI do).
import { defineConfig, devices } from "@playwright/test";

const WIDTHS = [390, 834, 1440, 1920] as const;
const THEMES = ["day", "night"] as const;
const height = (w: number) => (w < 600 ? 844 : w < 1024 ? 1194 : 1000);

export default defineConfig({
  testDir: "tests/e2e",
  snapshotPathTemplate: "{testDir}/__screenshots__/{projectName}/{testFilePath}/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["line"], ["html", { open: "never" }]] : "line",
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:4321",
    trace: "retain-on-failure",
  },
  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.01,
      animations: "disabled",
      caret: "hide",
    },
  },
  projects: [
    ...WIDTHS.flatMap((w) =>
      THEMES.map((t) => ({
        name: `chromium-${w}-${t}`,
        metadata: { width: w, theme: t },
        use: {
          ...devices["Desktop Chrome"],
          viewport: { width: w, height: height(w) },
          colorScheme: t === "night" ? ("dark" as const) : ("light" as const),
          hasTouch: w < 1024,
        },
      })),
    ),
    {
      name: "webkit-iphone-day",
      metadata: { width: 390, theme: "day", smoke: true },
      use: { ...devices["iPhone 14"] },
    },
    {
      name: "firefox-1440-day",
      metadata: { width: 1440, theme: "day", smoke: true },
      use: {
        ...devices["Desktop Firefox"],
        viewport: { width: 1440, height: 1000 },
      },
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "pnpm preview --port 4321 --host localhost --ignore-lock",
        url: "http://localhost:4321",
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
