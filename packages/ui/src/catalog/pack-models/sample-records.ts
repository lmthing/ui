import type { ModelField, PackModel } from "./model-schema";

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

function dateSample(
  sample: { days: [number, number]; dayStep?: number | undefined },
  base: string,
  i: number,
  salt: number,
) {
  const [from, to] = sample.days;
  const step = sample.dayStep ?? 1;
  return shiftDay(base, from + spread(Math.floor((to - from) / step) + 1, i, salt) * step);
}

/** The i-th pick from n choices: the first n records take every choice once (titles differ); later rounds and
 * other fields are shifted by their salt, so two fields with as many choices do not move in step. */
function pick(n: number, i: number, salt: number, title: boolean): number {
  if (n <= 1) return 0;
  const round = Math.floor(i / n);
  return (i + (title ? 0 : salt % n) + round * (1 + (salt % (n - 1)))) % n;
}

function fieldSample(
  field: ModelField,
  i: number,
  salt: number,
  title: boolean,
  key: string,
  positions: Record<string, number>,
  values: SampleRecord["values"],
  today: string,
  parents: (entity: string) => SampleRecord[],
): string | number | boolean | null {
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
      const after = field.sample.after ? values[field.sample.after] : undefined;
      const base = typeof after === "string" ? after.slice(0, 10) : today;
      const at = field.sample.with !== undefined ? positions[field.sample.with] : undefined;
      const listed = field.sample.values;
      const day =
        listed && at !== undefined
          ? shiftDay(base, listed[at % listed.length]!)
          : dateSample(field.sample, base, i, salt);
      if (field.kind === "date") return day;
      if (field.sample.at && at !== undefined)
        return `${day}T${field.sample.at[at % field.sample.at.length]!}:00Z`;
      const slots = clockSlots(field.sample);
      return `${day}T${slots[spread(slots.length, i, salt >>> 3)]!}:00Z`;
    }
    case "ref": {
      const list = parents(field.entity);
      if (!list.length) return null;
      const counts = field.sample?.counts ?? [];
      for (let k = 0, end = 0; k < Math.min(counts.length, list.length); k++)
        if (i < (end += counts[k]!)) return list[k]!.id;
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
    const sample = (fields[key]! as { sample?: { after?: string; with?: string } }).sample;
    for (const lead of [sample?.after, sample?.with]) if (lead && fields[lead]) visit(lead, seen);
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

/** The pack's sample records for `today`, generated deterministically from the model's sample rules. */
export function sampleRecords(model: PackModel, today: string): SampleFixture {
  const records: Record<string, SampleRecord[]> = {};
  for (const typeId of typeOrder(model)) {
    const type = model.types[typeId]!;
    const order = fieldOrder(type.fields);
    records[typeId] = Array.from({ length: type.count }, (_, i) => {
      const values: SampleRecord["values"] = {};
      const positions: Record<string, number> = {};
      for (const key of order)
        values[key] = fieldSample(
          type.fields[key]!,
          i,
          mix(`${model.pack}.${typeId}.${key}`),
          key === type.title,
          key,
          positions,
          values,
          today,
          (e) => (e === typeId ? [] : (records[e] ?? [])),
        );
      return { id: `${typeId}_${i + 1}`, values };
    });
  }
  return { today, records };
}
