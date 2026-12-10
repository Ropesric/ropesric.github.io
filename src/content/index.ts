// Typed access to the YAML copy. Pages and components read copy only through these helpers.
import { getEntry } from "astro:content";
import type { Site, Home, Services, Process, Why } from "./schemas";

type PageMap = { home: Home; services: Services; process: Process; why: Why };
export type PageName = keyof PageMap;
export type SitePageKey = keyof Site["pages"];

async function load<K extends "site" | PageName>(name: K) {
  const entry = await getEntry(name, name);
  if (!entry)
    throw new Error(`Content entry "${name}" not found: expected src/content/${name}.yaml`);
  return entry.data;
}

export async function getSite(): Promise<Site> {
  return (await load("site")) as Site;
}

export async function getPage<K extends PageName>(name: K): Promise<PageMap[K]> {
  return (await load(name)) as PageMap[K];
}

/** Title, heading and labels of a page, from site.yaml `pages`. */
export async function getPageMeta<K extends SitePageKey>(key: K): Promise<Site["pages"][K]> {
  return (await getSite()).pages[key];
}

/** Description and share image of a public page. Throws if the page has none (404 and /dev pages). */
export async function getSeo(
  key: "home" | "services" | "howWeWork" | "why" | "city",
): Promise<{ description: string; ogImage: string }> {
  const { description, ogImage } = (await getSite()).pages[key];
  return { description, ogImage };
}

/** The mailto link for the single call to action. */
export function mailto(site: Site): string {
  return `mailto:${site.email}`;
}
