import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// Static output for Cloudflare Workers static assets (wrangler config comes in E0-S03).
export default defineConfig({
  output: "static",
  site: "https://ropesric.com",
  // assetsInlineLimit 0: scripts ship as external files so the CSP (script-src 'self' + one boot hash) allows them.
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});
