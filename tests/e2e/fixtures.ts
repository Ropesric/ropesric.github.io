// Shared fixtures: theme per project, console-error capture, motion freezing, fake-data rules.
import { test as base, expect, type Page } from "@playwright/test";

export const ROUTES = ["/", "/services", "/how-we-work", "/why", "/city"] as const;
export const CONTACT_EMAIL = process.env.CONTACT_EMAIL ?? "hello@ropesric.com"; // ⚠ confirm in PRD
export const THEME_STORAGE_KEY = "ropesric-theme"; // keep in sync with <theme-toggle> (E1-S04)
// Only our own hosts (+ Cloudflare Web Analytics if enabled). Anything else = third-party tracking / data leak.
export const ALLOWED_HOSTS = [
  "localhost",
  "127.0.0.1",
  "ropesric.com",
  "www.ropesric.com",
  "static.cloudflareinsights.com",
];

type Meta = { width: number; theme: "day" | "night"; smoke?: boolean };

export const test = base.extend<{ meta: Meta; consoleErrors: string[]; foreignRequests: string[] }>(
  {
    // eslint-disable-next-line no-empty-pattern -- Playwright requires a destructuring pattern for fixtures
    meta: async ({}, use, info) => use(info.project.metadata as Meta),
    page: async ({ page, meta }, use) => {
      await page.addInitScript(
        ([key, t]) => {
          try {
            localStorage.setItem(key, t);
          } catch {
            /* storage may be blocked */
          }
          // documentElement does not exist yet when init scripts first run, so apply it once the parser has created it.
          const apply = () => {
            if (document.documentElement) document.documentElement.dataset.theme = t;
          };
          apply();
          document.addEventListener("readystatechange", apply);
        },
        [THEME_STORAGE_KEY, meta.theme] as const,
      );
      await use(page);
    },
    consoleErrors: async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("pageerror", (e) => errors.push(e.message));
      await use(errors);
    },
    foreignRequests: async ({ page }, use) => {
      const foreign: string[] = [];
      page.on("request", (r) => {
        const u = new URL(r.url());
        if (/^(data|blob):/.test(r.url()) || u.protocol === "mailto:") return;
        if (!ALLOWED_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith("." + h)))
          foreign.push(u.hostname);
      });
      await use(foreign);
    },
  },
);
export { expect };

/** Call first in Tab-order tests. */
export function skipTabOnMacWebkit(browserName: string) {
  const macWebkit = browserName === "webkit" && process.platform === "darwin";
  test.skip(macWebkit, "macOS WebKit skips links on Tab; runs on Linux CI and chromium");
}

export async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => (document as Document & { fonts?: FontFaceSet }).fonts?.ready);
}

export async function freezeMotion(page: Page) {
  await page.addStyleTag({
    content:
      "*,*::before,*::after{animation-play-state:paused!important;transition:none!important}",
  });
  await page.evaluate(() =>
    document.getAnimations().forEach((a) => {
      try {
        a.pause();
        a.currentTime = 0;
      } catch {
        /* scroll timelines */
      }
    }),
  );
}

export const slug = (route: string) =>
  route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "-");
