// Pure URL helpers for the SEO head. No copy lives here; strings come from src/content.

/** One canonical form: no trailing slash and no index.html, except the root. */
export function normalisePath(pathname: string): string {
  const path = pathname.replace(/\/index\.html$/, "/").replace(/\/{2,}/g, "/");
  return path.length > 1 ? path.replace(/\/+$/, "") : "/";
}

/** Absolute canonical URL for a page path on the given site origin. */
export function canonicalUrl(origin: string | URL, pathname: string): string {
  return new URL(normalisePath(pathname), origin).href;
}

/** Absolute URL for a site-relative asset path such as an OG image. */
export function absoluteUrl(origin: string | URL, assetPath: string): string {
  return new URL(assetPath, origin).href;
}
