// Zod schemas for all site copy. Pure (no `astro:content` import) so Vitest can load them.
// Rules: every string is non-empty, every link is a site path or mailto:, unknown keys fail the build.
import { z } from "astro/zod";

const text = z.string().min(1, "must not be empty");

const SITE_PATH = /^\/(?!\/)\S*$/;
const MAILTO = /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A site path ("/services", "/#top") or a mailto: link. No external URLs. */
export const link = z
  .string()
  .min(1, "must not be empty")
  .refine((v) => SITE_PATH.test(v) || MAILTO.test(v), {
    message: 'must be a site path starting with "/" or a "mailto:" link',
  });

const strict = <T extends z.ZodRawShape>(shape: T) => z.strictObject(shape);

const navLink = strict({ label: text, href: link });

const pageCopy = strict({
  title: text,
  heading: text,
  backLink: text.optional(),
  labels: z.record(z.string(), text).optional(),
});

/** Search and share fields. Public pages carry both; 404 and /dev pages omit them. */
export const DESCRIPTION_MIN = 50;
export const DESCRIPTION_MAX = 160;
const seoFields = {
  description: z
    .string()
    .min(DESCRIPTION_MIN, `must be at least ${DESCRIPTION_MIN} characters`)
    .max(DESCRIPTION_MAX, `must be at most ${DESCRIPTION_MAX} characters`),
  ogImage: z
    .string()
    .regex(/^\/(?!\/)[^\s]+\.(?:png|jpe?g|webp)$/i, 'must be a path like "/og/home.png"'),
};
const publicPageCopy = pageCopy.extend(seoFields);

/** /city under-construction banner (E3-S07). The email CTA label and address come from site.ctaLabel and site.email. */
export const cityPageCopy = publicPageCopy.extend({
  eyebrow: text,
  body: text,
  note: text,
  servicesLabel: text,
  servicesHref: link,
});

const EXTERNAL_URL = /^https:\/\/\S+$/;
const legalSection = strict({ heading: text, items: z.array(text).min(1) });
const legalPage = strict({
  title: text,
  heading: text,
  intro: text,
  sections: z.array(legalSection).min(1),
});

/** Draft legal pages. `lastReviewed` stays omitted until the owner approves the copy. */
const legalCopy = strict({
  draftBanner: text,
  lastReviewed: text.optional(),
  checklist: strict({ title: text, heading: text, soon: text, ask: text }),
  privacy: legalPage.extend({
    providerNote: text,
    provider: strict({
      label: text,
      href: z.string().regex(EXTERNAL_URL, 'must be an "https://" URL'),
    }),
    contactLabel: text,
  }),
  terms: legalPage.extend({ contactLabel: text }),
});

export const siteSchema = strict({
  brand: text,
  tagline: text,
  motto: text,
  email: z.string().min(1, "must not be empty").pipe(z.email()),
  ctaLabel: text,
  nav: z.array(navLink).min(1),
  footer: strict({
    columns: z.array(strict({ title: text, links: z.array(navLink).min(1) })).min(1),
    legal: text,
    note: text,
    humanNote: text,
  }),
  themeToggle: strict({ toNight: text, toDay: text }),
  a11y: strict({ skipLink: text, homeLabel: text, mainNavLabel: text, footerNavLabel: text }),
  legal: legalCopy,
  pages: strict({
    home: publicPageCopy,
    services: publicPageCopy,
    howWeWork: publicPageCopy,
    why: publicPageCopy,
    notFound: pageCopy,
    devTokens: pageCopy,
    devComponents: pageCopy,
    devScenes: pageCopy,
    city: cityPageCopy,
  }),
});

/** Fields copied from a board that show sample numbers or names, not real data. */
const illustrative = z.literal(true);

const cta = strict({ label: text, href: link });

const homeStop = strict({
  eyebrow: text,
  headline: text,
  body: text,
  link: cta,
  mock: z.array(text).min(1),
  illustrative,
});

export const homeSchema = strict({
  eyebrow: text,
  headline: strict({ line2: text }),
  lede: text,
  scrollHint: text,
  ridePass: strict({ label: text, count: text, meta: text }),
  scrollStart: text,
  stops: z.array(homeStop).length(4),
  closing: strict({ headline: text, line1: text, line2: text, gateHint: text }),
  cta: strict({ headline: text, body: text }),
  /** Labels drawn on the decorative road art (stop sign, tunnel portal). Counted in the Home word budget. */
  road: strict({ stop: text, tunnel: text }),
});

export const servicesSchema = strict({
  eyebrow: text,
  kicker: text,
  headline: text,
  lede: text,
  scrollHint: text,
  items: z
    .array(
      strict({
        number: text,
        name: text,
        headline: text,
        body: text,
        link: cta,
        aside: text,
      }),
    )
    .length(4),
  end: strict({ headline: text, sub: text, ship: text }),
  cta: strict({ headline: text, body: text }),
});

const processStep = strict({
  title: text,
  body: text,
  ai: text,
  human: text,
});

export const processSchema = strict({
  eyebrow: text,
  headline: text,
  lede: text,
  tagline: text,
  startHint: text,
  filterHint: text,
  chapters: z
    .array(
      strict({
        number: text,
        name: text,
        summary: text,
        steps: z.array(processStep).min(1),
      }),
    )
    .length(6),
  finale: strict({ headline: text, sub: text }),
  cta: strict({ headline: text, body: text }),
});

const BRACKETED = /\[[^\]]+\]/;
const IMAGE_PATH = /^\/images\/\S+\.(?:avif|webp|png|jpe?g|svg)$/i;

/**
 * One note on the Why-page billboard. Placeholders keep the board's [bracket] markers
 * (text, so screen readers hear them too). A real note needs a photo under /images/
 * and no brackets anywhere, so a fake testimonial can never ship unmarked.
 */
export const billboardNote = strict({
  photo: z.string().optional(),
  photoAlt: text,
  quote: text,
  name: text,
  role: text,
  placeholder: z.boolean(),
}).superRefine((n, ctx) => {
  const fail = (path: string, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message });
  if (n.placeholder) {
    if (!BRACKETED.test(n.name))
      fail("name", "placeholder note: name must keep its [bracket] marker");
    if (!BRACKETED.test(n.photoAlt))
      fail("photoAlt", "placeholder note: photoAlt must keep its [bracket] marker");
    return;
  }
  if (!n.photo || !IMAGE_PATH.test(n.photo))
    fail("photo", 'real note: photo is required and must be a path like "/images/name.jpg"');
  for (const k of ["photoAlt", "quote", "name", "role"] as const)
    if (BRACKETED.test(n[k])) fail(k, "real note: remove the [bracket] placeholder markers");
});

export const whySchema = strict({
  eyebrow: text,
  headline: text,
  lede: text,
  fitCheck: strict({
    title: text,
    progress: text,
    questions: z.array(text).length(3),
    yes: text,
    no: text,
    results: strict({ pending: text, allYes: text, someYes: text, noneYes: text }),
    cta: text,
  }),
  notes: z.array(billboardNote).min(1),
  reasons: strict({ title: text, items: z.array(text).length(3) }),
});

export type Site = z.infer<typeof siteSchema>;
export type Home = z.infer<typeof homeSchema>;
export type Services = z.infer<typeof servicesSchema>;
export type Process = z.infer<typeof processSchema>;
export type Why = z.infer<typeof whySchema>;
