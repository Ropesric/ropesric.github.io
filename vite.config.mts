import { defineConfig, loadEnv } from "vite";

function normalizeBasePath(value: string | undefined): string {
  if (!value || value.trim() === "/") return "/";

  const segment = value.trim().replace(/^\/+|\/+$/g, "");
  return segment ? `/${segment}/` : "/";
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");

  return {
    base: normalizeBasePath(env.BASE_PATH),
    publicDir: "public",
    build: {
      outDir: "dist",
      emptyOutDir: true,
      assetsInlineLimit: 0,
      rollupOptions: {
        input: [
          "index.html",
          "cube.html",
          "explore.html",
          "services.html",
          "process.html",
          "work.html",
          "about.html",
          "people.html",
          "contact.html",
          "game.html",
          "404.html",
        ],
      },
    },
  };
});
