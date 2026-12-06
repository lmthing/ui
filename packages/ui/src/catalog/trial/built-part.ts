import { z } from "zod";
import { fillsProblem, fillsSchema } from "../points";
import { trialLimits } from "./limits";

/** A component id: PascalCase, the same name for file, view and wire `c`. */
export const trialComponentId = z.string().regex(/^[A-Z][A-Za-z0-9]{1,39}$/u);
/** The part id names its ui branch, `trial/<part>`. */
export const partIdSchema = z.string().regex(/^[a-z][a-z0-9-]{1,47}$/u);
/** Lower-case hex SHA-256 of the part's canonical content (`partHash`). */
export const partHashSchema = z.string().regex(/^[a-f0-9]{64}$/u);

const line = z.string().trim().min(1).max(trialLimits.lineChars);

/**
 * The meta a trial part may declare: looks only. No actions, local state, variants,
 * clocks or media, so the validator and the phone have nothing to dispatch for it.
 */
export const trialMetaSchema = z.strictObject({
  id: trialComponentId,
  group: z.enum(["structure", "content", "data", "signature"]),
  purpose: line,
  pick: line,
  writeHints: z.array(line).min(1).max(trialLimits.writeHints).optional(),
  region: z.literal("body"),
  weight: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  tier: z.literal("phone"),
  realPath: line,
  parts: z
    .array(z.string().regex(/^[a-z][a-z_]*$/u))
    .min(1)
    .max(trialLimits.parts)
    .refine((parts) => parts[0] === "root" && new Set(parts).size === parts.length, {
      message: "Parts start with root and are unique",
    }),
  states: z.tuple([z.literal("filled")]),
  /** An extension (T6): the component and point it fills and the events it sends; absent for a trial part. */
  fills: fillsSchema.optional(),
});

/** The props as JSON Schema (draft 2020-12, from `z.toJSONSchema`): data, never code. */
export const trialPropsSchema = z
  .record(z.string(), z.json())
  .refine(
    (schema) => schema.type === "object" && JSON.stringify(schema).length <= trialLimits.propsChars,
    "Props must be one bounded JSON Schema object",
  );

/** What an app graph carries for a trial part it names: enough to validate and project. */
const trialPartObject = z.strictObject({
  part: partIdSchema,
  hash: partHashSchema,
  meta: trialMetaSchema,
  props: trialPropsSchema,
});
const fitsPoint = [
  (part: Pick<z.infer<typeof trialPartObject>, "meta" | "props">) => fillsProblem(part) === undefined,
  "An extension takes exactly its point's props",
] as const;
export const trialPartSchema = trialPartObject.refine(...fitsPoint);

/** One built part as the ui build writes it and the harness stores and serves it. */
export const builtPartSchema = trialPartObject
  .extend({
    examples: z.array(z.record(z.string(), z.json())).min(1).max(trialLimits.examples),
    /** The part's prompt Markdown, exactly as read. */
    prompt: z.string().min(1).max(trialLimits.promptChars),
    /** CommonJS for the web app; it may require only the host's trial scope. */
    module: z.string().min(1).max(trialLimits.moduleChars),
  })
  .refine(...fitsPoint);

export type TrialMeta = z.infer<typeof trialMetaSchema>;
export type TrialPart = z.infer<typeof trialPartSchema>;
export type BuiltPart = z.infer<typeof builtPartSchema>;
