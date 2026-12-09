import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// Static output for Cloudflare Workers static assets (wrangler config comes in E0-S03).
export default defineConfig({
  output: "static",
  site: "https://ropesric.com",
  vite: { plugins: [tailwindcss()] },
});
