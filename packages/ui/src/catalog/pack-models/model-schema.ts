import { z } from "zod";

/**
 * A pack's data model (lmthing recognisable apps, decisions 36 and 37): the record types its components show, how
 * they refer to each other, the rules for sample records, its usual jobs, and where each component is placed and
 * what fills it. Kinds, references and job operations use the app graph's own words (`protocol/src/graph`:
 * `field.ts` kinds, `ref` with `entity`, enum `values`/`labels`/`final`; `job-recipe.ts` `create`/`update`/`delete`
 * with `status: {field, from, to}`), so a model turns into planned records and jobs mechanically.
 * Money is stored in minor units, as in the graph; a component that shows money gets major units.
 */
const ref = z.string().regex(/^[a-z][a-z0-9_]*$/);
const path = z.string().regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/);
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const literal = z.union([z.string(), z.number(), z.boolean()]);

/** Dates relative to today (`days: [-30, -1]` is the past month), or to another date field of the record; with
 * `dayStep`, only every dayStep-th day of the range (`dayStep: 365` with `after`: whole years, as a warranty runs);
 * with `values` and `with`, the day offset at that text field's position (milk keeps days, rice months). */
const days = z.tuple([z.int(), z.int()]);
/**
 * A sample rule that holds while the record is in some state (round 2): `when` names fields of the same record, a
 * choice with its values, any other field with `set` or `empty`; the first case that matches applies. `empty`: the
 * field stays empty (an optional field: a pick-up order has no address); `sample`: the field's sample rule in this
 * case, over its usual one (a yearly task was last done months ago); `parent`: for a reference, the record it points
 * at has this date field within these days of today (a checked-in booking is on a class that has started).
 */
export const sampleCaseSchema = z.strictObject({
  when: z.record(ref, z.array(ref).min(1)),
  empty: z.literal(true).optional(),
  sample: z.record(z.string(), z.unknown()).optional(),
  parent: z.strictObject({ field: ref, days }).optional(),
});
export type SampleCase = z.infer<typeof sampleCaseSchema>;
const base = {
  label: z.string().min(1),
  required: z.boolean(),
  gaps: z.int().min(2).optional(),
  cases: z.array(sampleCaseSchema).min(1).optional(),
};
const dateSample = z.strictObject({
  days,
  after: ref.optional(),
  dayStep: z.int().positive().optional(),
  values: z.array(z.int()).min(1).optional(),
  with: ref.optional(),
});
/** Numbers spread over min..max by step; or, with `values`, taken in turn (with `with`, at that text field's position;
 * a `null` leaves an optional field empty there). `above`: when present, the number is above that numeric field of the
 * same record (a struck "was" price above the price). */
const range = z.strictObject({
  min: z.number(),
  max: z.number(),
  step: z.number().positive().optional(),
  values: z.array(z.number().nullable()).min(1).optional(),
  with: ref.optional(),
  above: ref.optional(),
});
function numeric<K extends "number" | "integer" | "money">(kind: K) {
  return z.strictObject({
    ...base,
    kind: z.literal(kind),
    min: z.number(),
    max: z.number(),
    unit: z.string().min(1).optional(),
    sample: range,
  });
}

export const modelFieldSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    ...base,
    kind: z.literal("text"),
    max: z.int().positive(),
    /** What the words name: a person's name never titles a class, a thing never names a person. */
    names: z.enum(["person", "thing", "place", "service", "event", "words", "code"]),
    /** `with`: take the same position as that field's pick, so facts of one record belong together. */
    sample: z.strictObject({ pool: z.array(z.string().min(1)).min(1), with: ref.optional() }),
  }),
  numeric("number"),
  numeric("integer"),
  numeric("money"),
  z.strictObject({
    ...base,
    kind: z.literal("boolean"),
    sample: z.strictObject({ pool: z.array(z.boolean()).min(1) }),
  }),
  z.strictObject({ ...base, kind: z.literal("date"), sample: dateSample }),
  z.strictObject({
    ...base,
    kind: z.literal("time"),
    /** `at` with `with`: the clock time at that text field's position (a reply comes after its question). */
    sample: z.strictObject({
      from: clock,
      to: clock,
      step: z.int().positive(),
      at: z.array(clock).min(1).optional(),
      with: ref.optional(),
    }),
  }),
  z.strictObject({
    ...base,
    kind: z.literal("instant"),
    /** `at` with `with`: the clock time at that text field's position (a morning routine runs in the morning). */
    sample: dateSample.extend({
      from: clock,
      to: clock,
      step: z.int().positive(),
      at: z.array(clock).min(1).optional(),
    }),
  }),
  z.strictObject({
    ...base,
    kind: z.literal("photo"),
    sample: z.strictObject({
      pool: z.array(z.string().regex(/^lib:[a-z][a-z0-9_]*$/)).min(1),
      with: ref.optional(),
    }),
  }),
  z.strictObject({
    ...base,
    kind: z.literal("enum"),
    values: z.array(z.strictObject({ value: ref, label: z.string().min(1) })).min(1),
    /** Values a record does not leave (the graph's `final`). */
    final: z.array(ref),
    /** Values the samples take, in turn; every value when absent. */
    sample: z.strictObject({ pool: z.array(ref).min(1) }).optional(),
  }),
  z.strictObject({
    ...base,
    kind: z.literal("ref"),
    entity: ref,
    /** `counts`: how many records point at each parent, in the parents' order (a full class has its bookings);
     * records past the listed counts spread over the parents as usual. `every`: every parent has at least one
     * record pointing at it (an order has its lines, a recipe its steps). */
    sample: z
      .strictObject({
        spread: z.literal(true).optional(),
        counts: z.array(z.int().min(0)).min(1).optional(),
        every: z.literal(true).optional(),
      })
      .optional(),
  }),
]);
export type ModelField = z.infer<typeof modelFieldSchema>;

export const modelTypeSchema = z.strictObject({
  name: z.string().min(1),
  plural: z.string().min(1),
  /** The field that names one record. */
  title: ref,
  /** How many sample records. */
  count: z.int().min(1).max(30),
  fields: z.record(ref, modelFieldSchema),
  /** Facts the pack's components work out from the fields, so an app never stores them (a care task's next due
   * date, from when it was last done and how often it repeats): `words` find a field that would repeat one. */
  derived: z
    .record(
      ref,
      z.strictObject({
        label: z.string().min(1),
        kind: z.enum(["text", "number", "integer", "money", "date", "time", "instant", "boolean"]),
        words: z.array(z.string().min(1)).min(1),
      }),
    )
    .optional(),
});
export type ModelType = z.infer<typeof modelTypeSchema>;

export const modelJobSchema = z.strictObject({
  name: z.string().min(1),
  role: ref,
  op: z.enum(["create", "update", "delete"]),
  on: ref,
  status: z.strictObject({ field: ref, from: z.array(ref).min(1).optional(), to: ref }).optional(),
  /** Fields the job writes from what the person enters or picks. */
  sets: z.array(ref).optional(),
  /** A repeating job (the graph's `schedule`): `last` is moved to today; the next one is due `interval` later. */
  repeats: z.strictObject({ interval: ref, last: ref, unit: z.enum(["days", "weeks", "months"]) }).optional(),
});
export type ModelJob = z.infer<typeof modelJobSchema>;

export type Source =
  | string
  | { goto: string }
  | { id: true }
  | { label: string }
  | { map: string; to: Record<string, string | number | boolean> }
  | { index: string }
  | { count: string; via: string; where?: Record<string, readonly string[]> | undefined }
  | { today: number; monday?: true | undefined }
  | { join: readonly [string, string] }
  | { one: string }
  | { values: string }
  | { labels: string }
  | { fixed: string | number | boolean; why: string }
  | { word: true }
  | { value: true }
  | { tally: string; field: string; reached?: true | undefined }
  | Rows
  | Group
  | Each;
export type Rows = {
  rows: string;
  via?: string | undefined;
  where?: Record<string, readonly string[]> | undefined;
  /** Only rows whose date field is the day shown (today plus `today` days). */
  day?: { field: string; today: number } | undefined;
  order?: string | undefined;
  cells: Record<string, Source>;
};
export type Group = {
  group: string;
  key: string;
  into: string;
  keyAs?: "value" | "word" | undefined;
  of: Rows;
};
/** One row per value of an enum field, of the type in scope or of `on`. */
export type Each = { each: string; on?: string | undefined; cells: Record<string, Source> };

const where = z.record(ref, z.array(ref).min(1));
export const sourceSchema: z.ZodType<Source> = z.lazy(() =>
  z.union([
    path,
    z.strictObject({ goto: z.string().min(1) }),
    z.strictObject({ id: z.literal(true) }),
    z.strictObject({ label: path }),
    z.strictObject({ map: path, to: z.record(z.string(), literal) }),
    z.strictObject({ index: path }),
    z.strictObject({ count: ref, via: ref, where: where.optional() }),
    /** A day from today; with `monday`, the Monday that starts its week. */
    z.strictObject({ today: z.int(), monday: z.literal(true).optional() }),
    /** A date and a time of the record, as one instant. */
    z.strictObject({ join: z.tuple([path, path]) }),
    /** A list holding the one value of a field (an event's one person, where the input takes several). */
    z.strictObject({ one: path }),
    z.strictObject({ values: path }),
    z.strictObject({ labels: path }),
    z.strictObject({ fixed: literal, why: z.string().min(1) }),
    z.strictObject({ word: z.literal(true) }),
    z.strictObject({ value: z.literal(true) }),
    /** Records of `tally` whose `field` is the choice in scope; with `reached`, that choice or any after it. */
    z.strictObject({ tally: ref, field: ref, reached: z.literal(true).optional() }),
    rowsSchema,
    z.strictObject({
      group: ref,
      key: z.string(),
      into: z.string(),
      keyAs: z.enum(["value", "word"]).optional(),
      of: rowsSchema,
    }),
    z.strictObject({ each: path, on: ref.optional(), cells: z.record(z.string(), sourceSchema) }),
  ]),
);
const rowsSchema: z.ZodType<Rows> = z.lazy(() =>
  z.strictObject({
    rows: ref,
    via: ref.optional(),
    where: where.optional(),
    day: z.strictObject({ field: ref, today: z.int() }).optional(),
    order: ref.optional(),
    cells: z.record(z.string(), sourceSchema),
  }),
);

/** What a declared component action does here: a job, opening the record, local looks, or nothing drawn. */
export const actionUseSchema = z.union([
  z.strictObject({ job: ref }),
  z.strictObject({ open: z.literal(true) }),
  /** A pick or entry that fills the named job's input; the job runs from its own control. */
  z.strictObject({ input: ref }),
  z.strictObject({ local: z.string().min(1) }),
  /** The control is not drawn with this placement's props (proved by a render). */
  z.strictObject({ hidden: z.string().min(1) }),
]);
export type ActionUse = z.infer<typeof actionUseSchema>;

export const componentUseSchema = z.strictObject({
  component: z.string().regex(/^[A-Z][A-Za-z0-9]*$/),
  roles: z.array(ref).min(1),
  /** A list of the type's records, or one record of it. */
  shows: z.enum(["list", "one"]),
  type: ref,
  where: where.optional(),
  /** Inputs, each from the records; constants only through `{ fixed }` for looks, never a fact. */
  props: z.record(z.string(), sourceSchema),
  /** Every declared action, as `part.action`. */
  actions: z.record(z.string(), actionUseSchema),
});
export type ComponentUse = z.infer<typeof componentUseSchema>;

export const packModelSchema = z.strictObject({
  pack: ref,
  roles: z.record(ref, z.strictObject({ name: z.string().min(1), purpose: z.string().min(1) })),
  types: z.record(ref, modelTypeSchema),
  jobs: z.record(ref, modelJobSchema),
  uses: z.array(componentUseSchema).min(1),
  /** Components of the pack this model does not place, each with why. */
  leaves: z.record(z.string(), z.string().min(1)),
});
export type PackModel = z.infer<typeof packModelSchema>;
