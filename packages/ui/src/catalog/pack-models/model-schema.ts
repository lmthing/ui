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
 * `values` lists day offsets in order; with `with`, use that text field's position (milk keeps days, rice months). */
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
/** With `period`, offsets start on Monday or the first of the month and stop at today. With `previousWeek`,
 * an unreached weekday uses its occurrence last week instead. Negative week offsets give visible history. */
const dateSample = z.strictObject({
  days,
  period: z.enum(["week", "month"]).optional(),
  previousWeek: z.literal(true).optional(),
  after: ref.optional(),
  dayStep: z.int().positive().optional(),
  values: z.array(z.int()).min(1).optional(),
  with: ref.optional(),
});
export type DateSample = z.infer<typeof dateSample>;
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
        /** `earlier`: points at a record listed before the one that ref field of the same record points at (a
         * task waits on an earlier task, so the links never loop). */
        earlier: ref.optional(),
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
  /** The graph builds this as its own workflow rather than an inline catalog action. */
  form: z.literal(true).optional(),
  status: z.strictObject({ field: ref, from: z.array(ref).min(1).optional(), to: ref }).optional(),
  /** Fields the job writes from what the person enters or picks. */
  sets: z.array(ref).optional(),
  /** A repeating job (the graph's `schedule`): `last` is moved to today; the next one is due `interval` later. */
  repeats: z.strictObject({ interval: ref, last: ref, unit: z.enum(["days", "weeks", "months"]) }).optional(),
  /**
   * The days the job may run on its record (P2c round 3): only while the date at `field` (a path through references,
   * `session.date`) is from `from` to `to` days after today. A check-in runs on the day of the session
   * (`{ field: "session.date", from: 0, to: 0 }`), never for next month's.
   */
  day: z.strictObject({ field: z.string().min(1), from: z.int(), to: z.int() }).optional(),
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
  | { today: number; monday?: true | undefined; month?: true | undefined }
  | { join: readonly [string, string] }
  | { one: string }
  | { fields: readonly string[] }
  | { values: string }
  | { labels: string }
  | { fixed: string | number | boolean; why: string }
  | { word: true }
  | { value: true }
  | { tally: string; field: string; reached?: true | undefined }
  | {
      sum: string;
      field: string;
      via?: string | undefined;
      where?: Record<string, readonly string[]> | undefined;
    }
  | { month: string }
  | { host: string }
  | { object: Record<string, Source> }
  | List
  | Per
  | Rows
  | Group
  | Each;
type Filter = {
  via?: string | undefined;
  /** Field values a row must have; besides choice values, `empty` and `set` test presence and `me` is the person
   * signed in (the identity of the placement's role). */
  where?: Record<string, readonly string[]> | undefined;
};
export type Rows = Filter & {
  rows: string;
  /** A separate read-only collection, not joined to the subject (e.g. candidates for a duplicate link). */
  independent?: true | undefined;
  /** This specialized list uses a matching query, but must never narrow a general-purpose screen. */
  existingFilterOnly?: true | undefined;
  /** Only rows whose date field is the day shown (today plus `today` days). */
  day?: { field: string; today: number } | undefined;
  /** A field path; with `desc`, largest first; `limit` keeps the first rows after ordering. */
  order?: string | undefined;
  desc?: true | undefined;
  limit?: number | undefined;
  /** Rows by the value of one of their own cells, largest first (a leaderboard by a sum); then `limit`. */
  rank?: string | undefined;
  cells: Record<string, Source>;
};
/** One field of each related row, as a list of plain values in order (a size's measurements, a task's
 * prerequisites); `last` keeps the last n after ordering (a team's recent form). */
export type List = Filter & {
  list: string;
  value: string;
  order?: string | undefined;
  desc?: true | undefined;
  last?: number | undefined;
};
/**
 * Rows counted (or a field summed, or `any`: whether one exists) per period, over `periods` periods from `from` days
 * after today (with `monday`, the Monday of that week); `split` cuts the list into lists of that length (weeks of
 * days). A habit's week, hours per weekday, checks per day over months.
 */
export type Per = Filter & {
  per: "day" | "week" | "month";
  rows: string;
  date: string;
  from: number;
  monday?: true | undefined;
  periods: number;
  sum?: string | undefined;
  any?: true | undefined;
  split?: number | undefined;
  /** A cap on each period's sum that the app keeps (a day holds at most 24 hours): the proof uses it as the bound,
   * and the built input's parse checks the samples against it. */
  max?: number | undefined;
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
    /** A day from today; with `monday`, the Monday that starts its week; with `month`, its year and month. */
    z.strictObject({ today: z.int(), monday: z.literal(true).optional(), month: z.literal(true).optional() }),
    /** The year and month of a date field (`2026-11`). */
    z.strictObject({ month: path }),
    /** A field of `sum`'s records summed (money stays money); with `via`, only the rows that point at the record. */
    z.strictObject({ sum: ref, field: path, via: ref.optional(), where: where.optional() }),
    /** A value no record holds: the host's device fills it (`hosts` of the model names it and why). */
    z.strictObject({ host: ref }),
    /** A nested input built field by field from the record in scope. */
    z.strictObject({ object: z.record(z.string(), sourceSchema) }),
    z.strictObject({
      list: ref,
      value: path,
      via: ref.optional(),
      where: where.optional(),
      order: path.optional(),
      desc: z.literal(true).optional(),
      last: z.int().positive().optional(),
    }),
    z.strictObject({
      per: z.enum(["day", "week", "month"]),
      rows: ref,
      date: ref,
      from: z.int(),
      monday: z.literal(true).optional(),
      periods: z.int().min(1).max(366),
      sum: path.optional(),
      any: z.literal(true).optional(),
      split: z.int().min(2).optional(),
      max: z.number().positive().optional(),
      via: ref.optional(),
      where: where.optional(),
    }),
    /** A date and a time of the record, as one instant. */
    z.strictObject({ join: z.tuple([path, path]) }),
    /** A list holding the one value of a field (an event's one person, where the input takes several). */
    z.strictObject({ one: path }),
    /** A list of fields in order, skipping empty values (a place breadcrumb). */
    z.strictObject({ fields: z.array(path).min(1) }),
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
    existingFilterOnly: z.literal(true).optional(),
    independent: z.literal(true).optional(),
    via: path.optional(),
    where: where.optional(),
    day: z.strictObject({ field: ref, today: z.int() }).optional(),
    order: path.optional(),
    desc: z.literal(true).optional(),
    limit: z.int().positive().optional(),
    rank: z.string().optional(),
    cells: z.record(z.string(), sourceSchema),
  }),
);

/** What a declared component action does here: a job, opening the record, local looks, or nothing drawn. */
export const actionUseSchema = z.union([
  // The same row can start a job or open the record without running that job.
  z.strictObject({ job: ref, open: z.literal(true).optional() }),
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
  roles: z.record(
    ref,
    z.strictObject({
      name: z.string().min(1),
      purpose: z.string().min(1),
      /** The type whose record is the person signed in with this role (the graph's role `identity`, read as
       * `me`); in the samples, that type's first record. */
      identity: ref.optional(),
    }),
  ),
  types: z.record(ref, modelTypeSchema),
  jobs: z.record(ref, modelJobSchema),
  uses: z.array(componentUseSchema).min(1),
  /** Inputs the host's device fills, never a record (a player's playhead, the signed-in device's state): the
   * planner knows no record feeds them. Each with its kind and why. */
  hosts: z
    .record(
      ref,
      z.strictObject({
        kind: z.enum(["text", "number", "integer", "boolean", "date", "time", "instant"]),
        why: z.string().min(1),
        sample: literal,
      }),
    )
    .optional(),
  /** Components of the pack this model does not place, each with why. */
  leaves: z.record(z.string(), z.string().min(1)),
});
export type PackModel = z.infer<typeof packModelSchema>;
