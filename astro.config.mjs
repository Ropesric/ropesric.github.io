import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";

// Pages that must stay out of the sitemap: 404, dev galleries and the noindex draft pages.
const EXCLUDED = /^https:\/\/ropesric\.com\/(?:404|dev|free-ai-checklist|privacy|terms)(?:\/|$)/;

// Static output for Cloudflare Workers static assets (wrangler config comes in E0-S03).
export default defineConfig({
  output: "static",
  site: "https://ropesric.com",
  integrations: [
    sitemap({
      filter: (page) => !EXCLUDED.test(page),
      // Match the canonical form in the page head: no trailing slash except the root.
      serialize: (item) => ({ ...item, url: item.url.replace(/(?<=.)\/$/, "") }),
    }),
  ],
  // assetsInlineLimit 0: scripts ship as external files so the CSP (script-src 'self' + one boot hash) allows them.
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});
