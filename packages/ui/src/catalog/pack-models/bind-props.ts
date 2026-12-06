import type { ComponentUse, ModelField, PackModel, Rows, Source } from "./model-schema";
import { shiftDay, type SampleFixture, type SampleRecord } from "./sample-records";

type Scope = {
  type: string;
  record?: SampleRecord | undefined;
  enum?: { field: Extract<ModelField, { kind: "enum" }>; value: string } | undefined;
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

const matches = (record: SampleRecord, where: Record<string, readonly string[]> | undefined) =>
  !where ||
  Object.entries(where).every(([key, allowed]) => allowed.includes(String(record.values[key] ?? "")));

function enumField(model: PackModel, type: string, path: string) {
  const found = resolvePath(model, type, path);
  return found?.field.kind === "enum" ? found.field : undefined;
}

function rowsOf(model: PackModel, fixture: SampleFixture, scope: Scope, source: Rows): SampleRecord[] {
  const all = (fixture.records[source.rows] ?? []).filter(
    (record) =>
      matches(record, source.where) &&
      (!source.via || record.values[source.via] === scope.record?.id) &&
      (!source.day ||
        String(record.values[source.day.field] ?? "").slice(0, 10) ===
          shiftDay(fixture.today, source.day.today)),
  );
  const order = source.order;
  return order
    ? [...all].sort((a, b) => String(a.values[order] ?? "").localeCompare(String(b.values[order] ?? "")))
    : all;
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
      (record) => record.values[source.via] === scope.record?.id && matches(record, source.where),
    ).length;
  if ("today" in source) {
    const day = shiftDay(fixture.today, source.today);
    return source.monday ? shiftDay(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7)) : day;
  }
  if ("one" in source) {
    const value = read(model, fixture, scope, source.one);
    return value === undefined || value === null ? undefined : [value];
  }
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
  if ("rows" in source)
    return rowsOf(model, fixture, scope, source).map((record) =>
      cellsOf(model, fixture, { type: source.rows, record }, source.cells),
    );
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
        .map((record) => cellsOf(model, fixture, { type: source.of.rows, record }, source.of.cells)),
    }));
  }
  const field = enumField(model, source.on ?? scope.type, source.each);
  return (field?.values ?? []).map(({ value }) =>
    cellsOf(model, fixture, { ...scope, enum: { field, value } as Scope["enum"] }, source.cells),
  );
}

/** The record a single-record placement shows: the first of its type that matches its filter. */
export function shownRecord(fixture: SampleFixture, use: ComponentUse, index = 0): SampleRecord | undefined {
  return (fixture.records[use.type] ?? []).filter((record) => matches(record, use.where))[index];
}

/** A placement's component input, built from the sample records alone (no model call, no invented value). */
export function bindProps(model: PackModel, fixture: SampleFixture, use: ComponentUse, index = 0) {
  const record = use.shows === "one" ? shownRecord(fixture, use, index) : undefined;
  return cellsOf(model, fixture, { type: use.type, ...(record && { record }) }, use.props) as Record<
    string,
    unknown
  >;
}
