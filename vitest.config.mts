// Unit tests only (Vitest). Playwright specs live in tests/ and run with `playwright test`, not here.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, "tests/**", ".claude/**", "dist/**"],
  },
});
