import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import {
  siteSchema,
  homeSchema,
  servicesSchema,
  processSchema,
  whySchema,
} from "./content/schemas";

// One YAML file per collection, one entry each (id = file name). Schemas are strict:
// a missing, empty or unknown field fails `astro build` with the file and field path.
const one = (name: string) => glob({ pattern: `${name}.yaml`, base: "./src/content" });

export const collections = {
  site: defineCollection({ loader: one("site"), schema: siteSchema }),
  home: defineCollection({ loader: one("home"), schema: homeSchema }),
  services: defineCollection({ loader: one("services"), schema: servicesSchema }),
  process: defineCollection({ loader: one("process"), schema: processSchema }),
  why: defineCollection({ loader: one("why"), schema: whySchema }),
};
