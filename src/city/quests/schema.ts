// Quest schema. Pure data validation: no DOM, no three.js (so the 2D fallback and
// reduced-motion mode can reuse the engine). Relative imports use ".ts" so Node can run
// scripts/validate-quests.ts directly; keep this file free of enums and parameter properties.
import { z } from "astro/zod";

/** Canonical step order. The reward step is implicit: it follows `result` and is `reward` in the quest. */
export const STEP_TYPES = ["dialog", "build", "rule", "result"] as const;
export type StepType = (typeof STEP_TYPES)[number];
export type EngineStepType = StepType | "reward";

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be a lowercase slug such as q1-get-found");
const text = z.string().trim().min(1, "must not be empty");

const dialogStep = z.strictObject({
  type: z.literal("dialog"),
  lines: z.array(text).min(1, "needs at least one line"),
});

const choice = z.strictObject({
  id: slug,
  label: text,
  /** The motto split: what the AI does. */
  ai: text,
  /** The motto split: what the human decides. */
  human: text,
  /** Optional caution shown on the card, for example a privacy check. */
  warn: text.optional(),
});

const buildStep = z
  .strictObject({
    type: z.literal("build"),
    prompt: text,
    pick: z.number().int().min(1),
    choices: z.array(choice).min(2, "needs at least two choices"),
  })
  .superRefine((step, ctx) => {
    if (step.pick > step.choices.length) {
      ctx.addIssue({
        code: "custom",
        path: ["pick"],
        message: `pick (${step.pick}) is larger than the number of choices (${step.choices.length})`,
      });
    }
    const seen = new Set<string>();
    step.choices.forEach((item, index) => {
      if (seen.has(item.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["choices", index, "id"],
          message: `duplicate choice id "${item.id}"`,
        });
      }
      seen.add(item.id);
    });
  });

const ruleStep = z.strictObject({ type: z.literal("rule"), text });

const resultStep = z.strictObject({
  type: z.literal("result"),
  text,
  /** Name of the city animation to play (resolved by the 3D layer, not here). */
  play: slug,
  /** Optional city piece that appears, for example "street-lamps". */
  unlock: slug.optional(),
});

export const stepSchema = z.discriminatedUnion("type", [
  dialogStep,
  buildStep,
  ruleStep,
  resultStep,
]);

const reward = z.strictObject({
  badge: slug,
  title: text,
});

export const questSchema = z
  .strictObject({
    id: slug,
    title: text,
    /** Quest copy is illustrative; real client names and results are never invented. */
    illustrative: z.literal(true, { error: "must be true: quest copy is illustrative" }),
    district: slug,
    npc: slug,
    summary: text,
    steps: z.array(stepSchema).min(1),
    reward,
  })
  .superRefine((quest, ctx) => {
    const order = new Map<string, number>(STEP_TYPES.map((type, index) => [type, index]));
    let last = -1;
    quest.steps.forEach((step, index) => {
      const rank = order.get(step.type) ?? -1;
      if (rank === last) {
        ctx.addIssue({
          code: "custom",
          path: ["steps", index, "type"],
          message: `step "${step.type}" repeats; each step type may appear once`,
        });
      } else if (rank < last) {
        ctx.addIssue({
          code: "custom",
          path: ["steps", index, "type"],
          message: `step "${step.type}" is out of order; expected ${STEP_TYPES.join(" > ")}`,
        });
      }
      last = Math.max(last, rank);
    });
    if (quest.steps[0]?.type !== "dialog") {
      ctx.addIssue({ code: "custom", path: ["steps", 0], message: "first step must be dialog" });
    }
    if (!quest.steps.some((step) => step.type === "build")) {
      ctx.addIssue({ code: "custom", path: ["steps"], message: "needs a build step" });
    }
    if (quest.steps[quest.steps.length - 1]?.type !== "result") {
      ctx.addIssue({
        code: "custom",
        path: ["steps", quest.steps.length - 1],
        message: "last step must be result (the reward follows it)",
      });
    }
  });

export const citizensSchema = z.strictObject({
  citizens: z
    .array(
      z.strictObject({
        id: slug,
        name: text,
        role: text,
        district: slug,
        illustrative: z.literal(true, { error: "must be true: citizens are illustrative" }),
      }),
    )
    .min(1),
});

export type Quest = z.infer<typeof questSchema>;
export type QuestStep = z.infer<typeof stepSchema>;
export type BuildStep = Extract<QuestStep, { type: "build" }>;
export type BuildChoice = BuildStep["choices"][number];
export type QuestReward = z.infer<typeof reward>;
export type Citizen = z.infer<typeof citizensSchema>["citizens"][number];
