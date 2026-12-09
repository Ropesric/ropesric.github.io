// Unit tests only (Vitest). Playwright specs (tests/e2e) and their templates run with `playwright test`, not here.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude,
      "tests/e2e/**",
      "tests/templates/**",
      ".claude/**",
      "dist/**",
    ],
  },
});
