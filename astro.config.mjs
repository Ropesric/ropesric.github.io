import { defineConfig } from "astro/config";

// Static output for Cloudflare Workers static assets (wrangler config comes in E0-S03).
export default defineConfig({
  output: "static",
  site: "https://ropesric.com",
});
