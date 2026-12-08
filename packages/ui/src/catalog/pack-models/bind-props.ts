import type { ComponentUse, ModelField, PackModel, Rows, Source } from "./model-schema";
import { perPeriod } from "./per-period";
import { shiftDay, type SampleFixture, type SampleRecord } from "./sample-records";

type Scope = {
  type: string;
  record?: SampleRecord | undefined;
  enum?: { field: Extract<ModelField, { kind: "enum" }>; value: string } | undefined;
  /** The id of the person signed in (the identity record of the placement's role). */
  me?: string | undefined;
};
type Value = string | number | boolean | null | undefined | Value[] | { [key: string]: Value };

/** The field a dotted path names from a type, following refs: `class.capacity` from a booking. */
export function resolvePath(
  model: PackModel,
  type: string,
  path: string,
): { field: ModelField; type: string; via: string[] } | undefined {
  const keys = path.split(".");
  let at = type;
  const via: string[] = [];
  for (const [i, key] of keys.entries()) {
    const field = model.types[at]?.fields[key];
    if (!field) return undefined;
    if (i === keys.length - 1) return { field, type: at, via };
    if (field.kind !== "ref") return undefined;
    via.push(key);
    at = field.entity;
  }
  return undefined;
}

function read(model: PackModel, fixture: SampleFixture, scope: Scope, path: string): Value {
  const keys = path.split(".");
  let type = scope.type;
  let record = scope.record;
  for (const [i, key] of keys.entries()) {
    if (!record) return undefined;
    const field = model.types[type]?.fields[key];
    const value = record.values[key];
    if (!field || value === null || value === undefined) return undefined;
    if (i === keys.length - 1)
      return field.kind === "money" && typeof value === "number" ? value / 100 : value;
    if (field.kind !== "ref") return undefined;
    type = field.entity;
    record = fixture.records[type]?.find(({ id }) => id === value);
  }
  return undefined;
}

/** Whether a record meets a filter: a value listed, `empty`/`set` for presence, `me` for the person signed in. */
export const matches = (
  record: SampleRecord,
  where: Readonly<Record<string, readonly string[]>> | undefined,
  me?: string,
) =>
  !where ||
  Object.entries(where).every(([key, allowed]) => {
    const value = record.values[key];
    if (value === null || value === undefined) return allowed.includes("empty");
    return (
      allowed.includes(String(value)) || allowed.includes("set") || (allowed.includes("me") && value === me)
    );
  });

/** A value of a record at a path through its refs (no money scaling): what rows are ordered by. */
function at(model: PackModel, fixture: SampleFixture, type: string, record: SampleRecord, path: string) {
  const value = read(model, fixture, { type, record }, path);
  const found = resolvePath(model, type, path);
  return found?.field.kind === "money" && typeof value === "number" ? value * 100 : value;
}
function ordered(
  model: PackModel,
  fixture: SampleFixture,
  type: string,
  records: SampleRecord[],
  order: string | undefined,
  desc: true | undefined,
) {
  if (!order) return records;
  const key = (record: SampleRecord) => at(model, fixture, type, record, order);
  const sorted = [...records].sort((a, b) => {
    const [x, y] = [key(a), key(b)];
    return typeof x === "number" && typeof y === "number"
      ? x - y
      : String(x ?? "").localeCompare(String(y ?? ""));
  });
  return desc ? sorted.reverse() : sorted;
}

function enumField(model: PackModel, type: string, path: string) {
  const found = resolvePath(model, type, path);
  return found?.field.kind === "enum" ? found.field : undefined;
}

/** The records of a type that a filter keeps, pointing at the record in scope when `via` is given. */
export function related(
  model: PackModel,
  fixture: SampleFixture,
  scope: Scope,
  type: string,
  filter: { via?: string | undefined; where?: Readonly<Record<string, readonly string[]>> | undefined },
) {
  return (fixture.records[type] ?? []).filter(
    (record) =>
      matches(record, filter.where, scope.me) &&
      (!filter.via || (scope.record && read(model, fixture, { type, record }, filter.via) === scope.record.id)),
  );
}

function rowsOf(model: PackModel, fixture: SampleFixture, scope: Scope, source: Rows): SampleRecord[] {
  const all = related(model, fixture, scope, source.rows, source).filter(
    (record) =>
      !source.day ||
      String(record.values[source.day.field] ?? "").slice(0, 10) ===
        shiftDay(fixture.today, source.day.today),
  );
  const rows = ordered(model, fixture, source.rows, all, source.order, source.desc);
  return source.limit === undefined || source.rank ? rows : rows.slice(0, source.limit);
}

/** Rows as cell objects; ranked by one of their own cells (largest first) when the source says so. */
function rowCells(model: PackModel, fixture: SampleFixture, scope: Scope, source: Rows) {
  const rows = rowsOf(model, fixture, scope, source).map((record) =>
    cellsOf(model, fixture, { type: source.rows, record, me: scope.me }, source.cells),
  );
  if (!source.rank) return rows;
  const rank = source.rank;
  const ranked = [...rows].sort((a, b) => Number(b[rank] ?? 0) - Number(a[rank] ?? 0));
  return source.limit === undefined ? ranked : ranked.slice(0, source.limit);
}

function cellsOf(model: PackModel, fixture: SampleFixture, scope: Scope, cells: Record<string, Source>) {
  const out: Record<string, Value> = {};
  for (const [key, source] of Object.entries(cells)) {
    const value = evaluate(model, fixture, scope, source);
    if (value !== undefined && value !== null) out[key] = value;
  }
  return out;
}

/** One source's value for the record (or enum value) in scope. */
export function evaluate(model: PackModel, fixture: SampleFixture, scope: Scope, source: Source): Value {
  if (typeof source === "string") return read(model, fixture, scope, source);
  if ("goto" in source) return source.goto;
  if ("id" in source) return scope.record?.id;
  if ("label" in source || "map" in source || "index" in source) {
    const path = "label" in source ? source.label : "map" in source ? source.map : source.index;
    const field = enumField(model, scope.type, path);
    const value = read(model, fixture, scope, path);
    if (typeof value !== "string" || !field) return undefined;
    if ("label" in source) return field.values.find((entry) => entry.value === value)?.label;
    if ("map" in source) return source.to[value];
    return field.values.findIndex((entry) => entry.value === value);
  }
  if ("count" in source)
    return (fixture.records[source.count] ?? []).filter(
      (record) => record.values[source.via] === scope.record?.id && matches(record, source.where, scope.me),
    ).length;
  if ("today" in source) {
    const day = shiftDay(fixture.today, source.today);
    if (source.month) return day.slice(0, 7);
    return source.monday ? shiftDay(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7)) : day;
  }
  if ("month" in source) {
    const value = read(model, fixture, scope, source.month);
    return typeof value === "string" ? value.slice(0, 7) : undefined;
  }
  if ("host" in source) return model.hosts?.[source.host]?.sample;
  if ("per" in source)
    return perPeriod(source, fixture.today, related(model, fixture, scope, source.rows, source), (record) =>
      read(model, fixture, { type: source.rows, record }, source.sum ?? ""),
    );
  if ("object" in source) return cellsOf(model, fixture, scope, source.object);
  if ("sum" in source)
    return related(model, fixture, scope, source.sum, source).reduce((total, record) => {
      const value = read(model, fixture, { type: source.sum, record }, source.field);
      return typeof value === "number" ? Math.round((total + value) * 1000) / 1000 : total;
    }, 0);
  if ("list" in source) {
    const rows = ordered(
      model,
      fixture,
      source.list,
      related(model, fixture, scope, source.list, source),
      source.order,
      source.desc,
    );
    const values = rows
      .map((record) => read(model, fixture, { type: source.list, record }, source.value))
      .filter((value) => value !== undefined && value !== null);
    return source.last === undefined ? values : values.slice(-source.last);
  }

  if ("one" in source) {
    const value = read(model, fixture, scope, source.one);
    return value === undefined || value === null ? undefined : [value];
  }
  if ("fields" in source)
    return source.fields.map((path) => read(model, fixture, scope, path)).filter((value) => value != null);
  if ("join" in source) {
    const [date, time] = source.join.map((part) => read(model, fixture, scope, part));
    return typeof date === "string" && typeof time === "string" ? `${date}T${time}:00Z` : undefined;
  }
  if ("values" in source || "labels" in source) {
    const field = enumField(model, scope.type, "values" in source ? source.values : source.labels);
    return field?.values.map((entry) => ("values" in source ? entry.value : entry.label));
  }
  if ("fixed" in source) return source.fixed;
  if ("word" in source)
    return scope.enum?.field.values.find(({ value }) => value === scope.enum?.value)?.label;
  if ("value" in source) return scope.enum?.value;
  if ("tally" in source) {
    const order = scope.enum?.field.values.map(({ value }) => value) ?? [];
    const at = order.indexOf(scope.enum?.value ?? "");
    return (fixture.records[source.tally] ?? []).filter((record) =>
      source.reached
        ? order.indexOf(String(record.values[source.field])) >= at
        : record.values[source.field] === scope.enum?.value,
    ).length;
  }
  if ("rows" in source) return rowCells(model, fixture, scope, source);
  if ("group" in source) {
    const records = rowsOf(model, fixture, scope, source.of);
    const field = model.types[source.of.rows]?.fields[source.group];
    const present = new Set(records.map((record) => String(record.values[source.group] ?? "")));
    // An enum groups in its declared order (breakfast before lunch); anything else in sort order (dates).
    const keys =
      field?.kind === "enum"
        ? field.values.map(({ value }) => value).filter((value) => present.has(value))
        : [...present].sort();
    return keys.map((key) => ({
      [source.key]:
        source.keyAs === "word" && field?.kind === "enum"
          ? (field.values.find(({ value }) => value === key)?.label ?? key)
          : key,
      [source.into]: records
        .filter((record) => String(record.values[source.group] ?? "") === key)
        .map((record) =>
          cellsOf(model, fixture, { type: source.of.rows, record, me: scope.me }, source.of.cells),
        ),
    }));
  }
  const field = enumField(model, source.on ?? scope.type, source.each);
  return (field?.values ?? []).map(({ value }) =>
    cellsOf(model, fixture, { ...scope, enum: { field, value } as Scope["enum"] }, source.cells),
  );
}

/** The record a single-record placement shows: the first of its type that matches its filter. */
export function shownRecord(
  fixture: SampleFixture,
  use: ComponentUse,
  index = 0,
  me?: string,
): SampleRecord | undefined {
  return (fixture.records[use.type] ?? []).filter((record) => matches(record, use.where, me))[index];
}

/** The person signed in for a placement: the first record of its first role's identity type, in the samples. */
export function meOf(model: PackModel, fixture: SampleFixture, use: ComponentUse): string | undefined {
  const identity = use.roles.map((role) => model.roles[role]?.identity).find(Boolean);
  return identity ? fixture.records[identity]?.[0]?.id : undefined;
}

/** A placement's component input, built from the sample records alone (no model call, no invented value). */
export function bindProps(model: PackModel, fixture: SampleFixture, use: ComponentUse, index = 0) {
  const me = meOf(model, fixture, use);
  const record = use.shows === "one" ? shownRecord(fixture, use, index, me) : undefined;
  return cellsOf(model, fixture, { type: use.type, me, ...(record && { record }) }, use.props) as Record<
    string,
    unknown
  >;
}
