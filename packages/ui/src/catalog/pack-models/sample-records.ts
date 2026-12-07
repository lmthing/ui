import type { DateSample, ModelField, PackModel, SampleCase } from "./model-schema";

/** One sample record: a ref field holds the id of the record it points to; an empty optional field is null. */
export type SampleRecord = { id: string; values: Record<string, string | number | boolean | null> };
export type SampleFixture = { today: string; records: Record<string, SampleRecord[]> };

const dayMs = 86_400_000;
/** A date `n` days from `day` (both `YYYY-MM-DD`, UTC). */
export function shiftDay(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * dayMs).toISOString().slice(0, 10);
}
export const dayGap = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / dayMs);
export const mondayOf = (day: string) => shiftDay(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
const minutesOf = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));
const clockOf = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** A stable small number from a name: the same model and today always give the same records. */
function mix(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}
/** The i-th of n choices, spread so neighbours differ (a stride co-prime with n). */
function spread(n: number, i: number, salt: number): number {
  if (n <= 1) return 0;
  let stride = 1 + (salt % (n - 1));
  while (gcd(stride, n) !== 1) stride += 1;
  return (salt + i * stride) % n;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** The choices a time sample walks: every `step` minutes from `from` to `to`. */
export function clockSlots(sample: { from: string; to: string; step: number }): string[] {
  const out: string[] = [];
  for (let m = minutesOf(sample.from); m <= minutesOf(sample.to); m += sample.step) out.push(clockOf(m));
  return out;
}

function numberSample(
  field: Extract<ModelField, { kind: "number" | "integer" | "money" }>,
  i: number,
  salt: number,
) {
  const step = field.sample.step ?? 1;
  const n = Math.floor((field.sample.max - field.sample.min) / step + 1e-9) + 1;
  return Math.round((field.sample.min + spread(n, i, salt) * step) * 1000) / 1000;
}

function periodDay(sample: DateSample, today: string, offset: number): string {
  const start = sample.period === "week" ? mondayOf(today) : `${today.slice(0, 7)}-01`;
  const day = shiftDay(start, offset);
  if (day <= today) return day;
  return sample.previousWeek ? shiftDay(day, -7) : today;
}

/** Whether a day can be picked by this calendar-aligned sample rule. */
export function inSamplePeriod(sample: DateSample, today: string, day: string): boolean {
  const [from, to] = sample.days;
  const step = sample.dayStep ?? 1;
  const offsets =
    sample.values ?? Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
  return offsets.some((offset) => periodDay(sample, today, offset) === day);
}

/** The i-th pick from n choices: the first n records take every choice once (titles differ); later rounds and
 * other fields are shifted by their salt, so two fields with as many choices do not move in step. */
function pick(n: number, i: number, salt: number, title: boolean): number {
  if (n <= 1) return 0;
  const round = Math.floor(i / n);
  return (i + (title ? 0 : salt % n) + round * (1 + (salt % (n - 1)))) % n;
}

/** The first case of a field whose `when` the record's values meet: a choice by its value, any other field by
 * `set` or `empty`. */
export function sampleCaseOf(
  field: ModelField,
  values: Readonly<Record<string, unknown>>,
): SampleCase | undefined {
  const meets = (value: unknown, allowed: readonly string[]) =>
    value === null || value === undefined
      ? allowed.includes("empty")
      : (typeof value === "string" && allowed.includes(value)) || allowed.includes("set");
  return field.cases?.find((entry) =>
    Object.entries(entry.when).every(([key, allowed]) => meets(values[key], allowed)),
  );
}

/** The field with the sample rule of its matching case over its own. */
export function caseField(field: ModelField, values: Readonly<Record<string, unknown>>): ModelField {
  const entry = sampleCaseOf(field, values);
  return entry?.sample ? ({ ...field, sample: { ...field.sample, ...entry.sample } } as ModelField) : field;
}

/** Whether a record's date or instant value is within `days` of today. */
export function withinDays(value: unknown, days: readonly [number, number], today: string) {
  if (typeof value !== "string") return false;
  const gap = dayGap(today, value.slice(0, 10));
  return gap >= days[0] && gap <= days[1];
}

function fieldSample(
  declared: ModelField,
  i: number,
  salt: number,
  title: boolean,
  key: string,
  positions: Record<string, number>,
  values: SampleRecord["values"],
  today: string,
  parents: (entity: string) => SampleRecord[],
): string | number | boolean | null {
  const matched = sampleCaseOf(declared, values);
  if (matched?.empty) return null;
  const field = caseField(declared, values);
  if (!field.required && field.gaps && (i + 1) % field.gaps === 0) return null;
  switch (field.kind) {
    case "text":
    case "photo": {
      const leader = "with" in field.sample ? field.sample.with : undefined;
      const at = leader !== undefined ? positions[leader] : undefined;
      const index = at ?? pick(field.sample.pool.length, i, salt, title);
      if (leader === undefined) positions[key] = index;
      return field.sample.pool[index % field.sample.pool.length]!;
    }
    case "boolean":
      return field.sample.pool[i % field.sample.pool.length]!;
    case "number":
    case "integer":
    case "money":
      if (field.sample.values) {
        const at = field.sample.with !== undefined ? positions[field.sample.with] : undefined;
        return field.sample.values[(at ?? i) % field.sample.values.length]!;
      }
      return numberSample(field, i, salt);
    case "enum": {
      // An enum walks its pool in order: the pool states how often each value comes up.
      const pool = field.sample?.pool ?? field.values.map(({ value }) => value);
      return pool[i % pool.length]!;
    }
    case "time": {
      const at = field.sample.with !== undefined ? positions[field.sample.with] : undefined;
      if (field.sample.at && at !== undefined) return field.sample.at[at % field.sample.at.length]!;
      const slots = clockSlots(field.sample);
      return slots[spread(slots.length, i, salt)]!;
    }
    case "date":
    case "instant": {
      const { sample } = field;
      const after = sample.after ? values[sample.after] : undefined;
      const base = typeof after === "string" ? after.slice(0, 10) : today;
      const at = sample.with !== undefined ? positions[sample.with] : undefined;
      const listed = sample.values;
      const [from, to] = sample.days;
      const step = sample.dayStep ?? 1;
      const offset = listed
        ? listed[(at ?? i) % listed.length]!
        : from + spread(Math.floor((to - from) / step) + 1, i, salt) * step;
      const day = sample.period ? periodDay(sample, today, offset) : shiftDay(base, offset);
      if (field.kind === "date") return day;
      if (field.sample.at && at !== undefined)
        return `${day}T${field.sample.at[at % field.sample.at.length]!}:00Z`;
      const slots = clockSlots(field.sample);
      return `${day}T${slots[spread(slots.length, i, salt >>> 3)]!}:00Z`;
    }
    case "ref": {
      const all = parents(field.entity);
      if (!all.length) return null;
      // A case's parent rule keeps the record on a parent whose date fits (a checked-in booking, a class that began).
      const rule = matched?.parent;
      const fits = (parent: SampleRecord) => !rule || withinDays(parent.values[rule.field], rule.days, today);
      const counts = field.sample?.counts ?? [];
      for (let k = 0, end = 0; k < Math.min(counts.length, all.length); k++)
        if (i < (end += counts[k]!) && fits(all[k]!)) return all[k]!.id;
      // Every parent first, one record each, then the rest spread.
      if (field.sample?.every && !counts.length && i < all.length && fits(all[i]!)) return all[i]!.id;
      const list = all.filter(fits).length ? all.filter(fits) : all;
      return list[pick(list.length, i, salt, false)]!.id;
    }
  }
}

/** Fields in an order where the fields a sample follows (a date's `after`, a `with`) come first. */
function fieldOrder(fields: Record<string, ModelField>): string[] {
  const done: string[] = [];
  const visit = (key: string, seen: Set<string>) => {
    if (done.includes(key) || seen.has(key)) return;
    seen.add(key);
    const field = fields[key]! as {
      sample?: { after?: string; with?: string; earlier?: string };
      cases?: SampleCase[];
    };
    const leads = [
      field.sample?.after,
      field.sample?.with,
      field.sample?.earlier,
      ...(field.cases ?? []).flatMap((entry) => [
        ...Object.keys(entry.when),
        ...["after", "with"].map(
          (k) => (entry.sample as Record<string, unknown> | undefined)?.[k] as string | undefined,
        ),
      ]),
    ];
    for (const lead of leads) if (lead && lead !== key && fields[lead]) visit(lead, seen);
    done.push(key);
  };
  for (const key of Object.keys(fields)) visit(key, new Set());
  return done;
}

/** Types in an order where every type a ref points to comes first. */
export function typeOrder(model: PackModel): string[] {
  const done: string[] = [];
  const visit = (id: string, seen: Set<string>) => {
    if (done.includes(id) || seen.has(id) || !model.types[id]) return;
    seen.add(id);
    for (const field of Object.values(model.types[id].fields))
      if (field.kind === "ref" && field.entity !== id) visit(field.entity, seen);
    done.push(id);
  };
  for (const id of Object.keys(model.types)) visit(id, new Set());
  return done;
}

/**
 * The i-th record of a type by the sample rules. A value in `given` stands as it is (an app's own choice of status,
 * set before the rules run), and the rules that follow it, its cases, read it.
 */
export function sampleValues(
  model: PackModel,
  typeId: string,
  i: number,
  today: string,
  parents: (entity: string) => SampleRecord[],
  given: Readonly<SampleRecord["values"]> = {},
): SampleRecord["values"] {
  const type = model.types[typeId]!;
  const values: SampleRecord["values"] = {};
  const positions: Record<string, number> = {};
  for (const key of fieldOrder(type.fields)) {
    const value = fieldSample(
      type.fields[key]!,
      i,
      mix(`${model.pack}.${typeId}.${key}`),
      key === type.title,
      key,
      positions,
      values,
      today,
      parents,
    );
    values[key] = Object.hasOwn(given, key) ? given[key]! : value;
  }
  for (const [key, field] of Object.entries(type.fields))
    if (field.kind === "ref" && field.sample?.earlier && !Object.hasOwn(given, key))
      orderPair(values, key, field.sample.earlier, parents(field.entity));
  return values;
}

/** Two refs to one type where `key` must point before `later` (a prerequisite before its task): the pair is put in
 * order, and a pair on one record moves apart (the record before it, or the second record for the first). */
function orderPair(values: SampleRecord["values"], key: string, later: string, all: readonly SampleRecord[]) {
  const a = all.findIndex(({ id }) => id === values[key]);
  const b = all.findIndex(({ id }) => id === values[later]);
  if (a < 0 || b < 0 || all.length < 2) return;
  const [first, second] = a === b ? (a > 0 ? [a - 1, a] : [0, 1]) : [Math.min(a, b), Math.max(a, b)];
  values[key] = all[first]!.id;
  values[later] = all[second]!.id;
}

/** The pack's sample records for `today`, generated deterministically from the model's sample rules. A ref to the
 * record's own type points at an earlier record (the first records are roots), so a tree never loops. */
export function sampleRecords(model: PackModel, today: string): SampleFixture {
  const records: Record<string, SampleRecord[]> = {};
  for (const typeId of typeOrder(model)) {
    const type = model.types[typeId]!;
    // Built one by one, so a ref to its own type (a place inside a place) sees the records made before it.
    const own: SampleRecord[] = (records[typeId] = []);
    for (let i = 0; i < type.count; i++)
      own.push({
        id: `${typeId}_${i + 1}`,
        values: sampleValues(model, typeId, i, today, (e) => records[e] ?? []),
      });
  }
  return { today, records };
}
