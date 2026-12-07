import type { ModelField, PackModel, Source } from "./model-schema";
import { resolvePath } from "./bind-props";

/** What a scalar source gives a component: its kind and domain, as far as code can know it without records. */
export type SourceInfo = {
  kind: ModelField["kind"] | "id" | "goto" | "words" | "month";
  required: boolean;
  values?: readonly string[];
  min?: number;
  max?: number;
  maxLength?: number;
  names?: string;
  fixed?: true;
  says: string;
};
export type EnumScope = Extract<ModelField, { kind: "enum" }> | undefined;

const longest = (texts: readonly string[]) => Math.max(0, ...texts.map((text) => [...text].length));

function fieldInfo(field: ModelField, required: boolean, says: string): SourceInfo {
  const info: SourceInfo = { kind: field.kind, required: required && field.required, says };
  if (field.kind === "text") return { ...info, maxLength: longest(field.sample.pool), names: field.names };
  if (field.kind === "enum") return { ...info, values: field.values.map(({ value }) => value) };
  if (field.kind === "number" || field.kind === "integer" || field.kind === "money") {
    const scale = field.kind === "money" ? 100 : 1;
    return { ...info, min: field.min / scale, max: field.max / scale };
  }
  return info;
}

/** The kind and domain of one scalar source read from records of `type`; a string names what is wrong. */
export function sourceInfo(
  model: PackModel,
  type: string,
  source: Source,
  each: EnumScope,
  where?: Readonly<Record<string, readonly string[]>>,
): SourceInfo | string {
  if (typeof source === "string") {
    const found = resolvePath(model, type, source);
    if (!found) return `no field ${source} on ${type}`;
    // A reference shows the record it points at by its title (a booking's client by the client's name), as hosts read it.
    if (found.field.kind === "ref") {
      const target = model.types[found.field.entity];
      if (target && target.title !== source.split(".").at(-1))
        return sourceInfo(model, type, `${source}.${target.title}`, each, where);
    }
    const only = where?.[source];
    if (only && found.field.kind === "enum")
      return {
        ...fieldInfo(found.field, found.via.length === 0, `${type}.${source} (${only.join(", ")})`),
        values: only,
      };
    const refsRequired = found.via.every((_, i) => {
      const hop = resolvePath(model, type, found.via.slice(0, i + 1).join("."));
      return hop?.field.required ?? false;
    });
    return fieldInfo(found.field, refsRequired, `${type}.${source} (${found.field.kind})`);
  }
  if ("goto" in source) return { kind: "goto", required: true, says: `opens ${source.goto}` };
  if ("id" in source) return { kind: "id", required: true, says: `${type} id` };
  if ("label" in source || "index" in source || "map" in source) {
    const path = "label" in source ? source.label : "index" in source ? source.index : source.map;
    const found = resolvePath(model, type, path);
    if (found?.field.kind !== "enum") return `${path} on ${type} is not a choice`;
    const { field } = found;
    const values = field.values.map(({ value }) => value);
    if ("label" in source)
      return {
        kind: "words",
        required: field.required,
        maxLength: longest(field.values.map(({ label }) => label)),
        says: `the word for ${type}.${path}`,
      };
    if ("index" in source)
      return {
        kind: "integer",
        required: field.required,
        min: 0,
        max: values.length - 1,
        says: `position of ${path}`,
      };
    // Rows filtered on this field only ever hold the values the filter admits.
    const admitted = where?.[path] ?? values;
    const missing = admitted.filter((value) => !Object.hasOwn(source.to, value));
    if (missing.length) return `${path} maps no value for ${missing.join(", ")}`;
    const targets = admitted.map((value) => source.to[value]!);
    const says = `${type}.${path} mapped value by value`;
    if (targets.every((target) => typeof target === "boolean"))
      return { kind: "boolean", required: field.required, says };
    if (targets.every((target) => typeof target === "number"))
      return {
        kind: targets.every(Number.isInteger) ? "integer" : "number",
        required: field.required,
        min: Math.min(...(targets as number[])),
        max: Math.max(...(targets as number[])),
        says,
      };
    if (targets.every((target) => typeof target === "string"))
      return { kind: "enum", required: field.required, values: [...new Set(targets as string[])], says };
    return `${path} maps to mixed kinds`;
  }
  if ("count" in source || "tally" in source) {
    const counted = "count" in source ? source.count : source.tally;
    const target = model.types[counted];
    if (!target) return `no type ${counted}`;
    if ("count" in source) {
      const via = target.fields[source.via];
      if (via?.kind !== "ref" || via.entity !== type)
        return `${counted}.${source.via} does not point at ${type}`;
    } else if (!each || !target.fields[source.field])
      return `tally of ${counted}.${source.field} outside a choice`;
    return { kind: "integer", required: true, min: 0, max: target.count, says: `count of ${target.plural}` };
  }
  if ("today" in source)
    return {
      kind: source.month ? "month" : "date",
      required: true,
      says: `the ${source.month ? "month" : "day"} shown (today ${source.today >= 0 ? "+" : ""}${source.today})`,
    };
  if ("per" in source) return "a list per period where one value is needed";
  if ("month" in source) {
    const found = resolvePath(model, type, source.month);
    if (found?.field.kind !== "date" && found?.field.kind !== "instant")
      return `${source.month} on ${type} is not a date`;
    return { kind: "month", required: found.field.required, says: `the month of ${type}.${source.month}` };
  }
  if ("host" in source) {
    const host = model.hosts?.[source.host];
    if (!host) return `no host input ${source.host}`;
    return { kind: host.kind, required: true, says: `host input ${source.host}: ${host.why}` };
  }
  if ("sum" in source) {
    const target = model.types[source.sum];
    const found = resolvePath(model, source.sum, source.field);
    if (!target || !found) return `no field ${source.field} on ${source.sum}`;
    const { field } = found;
    if (field.kind !== "number" && field.kind !== "integer" && field.kind !== "money")
      return `${source.sum}.${source.field} is not a number`;
    const scale = field.kind === "money" ? 100 : 1;
    if (source.via) {
      const via = target.fields[source.via];
      if (via?.kind !== "ref" || via.entity !== type)
        return `${source.sum}.${source.via} does not point at ${type}`;
    }
    return {
      kind: field.kind,
      required: true,
      min: Math.min(0, (field.min / scale) * target.count),
      max: Math.max(0, (field.max / scale) * target.count),
      says: `the sum of ${target.plural.toLowerCase()}' ${source.field}`,
    };
  }
  if ("join" in source) {
    const [date, time] = source.join.map((part) => resolvePath(model, type, part));
    if (date?.field.kind !== "date" || time?.field.kind !== "time")
      return `${source.join.join(" + ")} is not a date and a time`;
    return {
      kind: "instant",
      required: date.field.required && time.field.required,
      says: `${type}.${source.join.join(" at ")}`,
    };
  }
  if ("fixed" in source) {
    const kind =
      typeof source.fixed === "boolean" ? "boolean" : typeof source.fixed === "number" ? "integer" : "enum";
    return {
      kind,
      required: true,
      fixed: true,
      ...(kind === "enum" && { values: [String(source.fixed)] }),
      ...(kind === "integer" && { min: Number(source.fixed), max: Number(source.fixed) }),
      says: `fixed ${JSON.stringify(source.fixed)}: ${source.why}`,
    };
  }
  if ("word" in source || "value" in source) {
    if (!each) return "a choice's word or value outside a choice";
    return "word" in source
      ? {
          kind: "words",
          required: true,
          maxLength: longest(each.values.map(({ label }) => label)),
          says: "the choice's word",
        }
      : {
          kind: "enum",
          required: true,
          values: each.values.map(({ value }) => value),
          says: "the choice's value",
        };
  }
  return "a list where one value is needed";
}

/** What one item of a list source gives, and how the list is made; a string names what is wrong. */
export function listInfo(
  model: PackModel,
  type: string,
  source: Source,
  each: EnumScope,
): { item: SourceInfo; says: string; type?: string } | string {
  if (typeof source !== "object") return "one value where a list is needed";
  if ("one" in source) {
    const found = resolvePath(model, type, source.one);
    if (!found) return `no field ${source.one} on ${type}`;
    const item = { ...fieldInfo(found.field, true, `${type}.${source.one}`), required: true };
    return { item, says: `[${type}.${source.one}]` };
  }
  if ("values" in source || "labels" in source) {
    const path = "values" in source ? source.values : source.labels;
    const found = resolvePath(model, type, path);
    if (found?.field.kind !== "enum") return `${path} on ${type} is not a choice`;
    const item: SourceInfo =
      "values" in source
        ? { kind: "enum", required: true, values: found.field.values.map(({ value }) => value), says: path }
        : {
            kind: "words",
            required: true,
            maxLength: longest(found.field.values.map(({ label }) => label)),
            says: path,
          };
    return { item, says: `the ${"values" in source ? "values" : "words"} of ${path}` };
  }
  if ("list" in source) {
    const target = model.types[source.list];
    if (!target) return `no type ${source.list}`;
    const item = sourceInfo(model, source.list, source.value, each);
    if (typeof item === "string") return item;
    const ref = resolvePath(model, source.list, source.value)?.field.kind === "ref";
    return {
      item: { ...(ref ? { ...item, kind: "id" as const } : item), required: true },
      says: `${source.value} of each ${target.name.toLowerCase()}${source.via ? ` of the ${model.types[type]?.name.toLowerCase() ?? type}` : ""}${source.order ? ` by ${source.order}` : ""}${source.last ? `, the last ${source.last}` : ""}`,
      type: source.list,
    };
  }
  if ("per" in source) {
    const target = model.types[source.rows];
    if (!target) return `no type ${source.rows}`;
    const date = target.fields[source.date];
    if (date?.kind !== "date" && date?.kind !== "instant")
      return `${source.rows}.${source.date} is not a date`;
    const how = source.any ? "whether any" : source.sum ? `${source.sum} summed` : "count";
    const says = `${target.plural.toLowerCase()} per ${source.per} (${how}), ${source.periods} ${source.per}s`;
    if (source.any) return { item: { kind: "boolean", required: true, says }, says, type: source.rows };
    if (!source.sum)
      return {
        item: { kind: "integer", required: true, min: 0, max: target.count, says },
        says,
        type: source.rows,
      };
    const summed = sourceInfo(model, type, { sum: source.rows, field: source.sum }, each);
    if (typeof summed === "string") return summed;
    const max = Math.min(source.max ?? Infinity, summed.max ?? Infinity);
    return {
      item: {
        ...summed,
        ...(Number.isFinite(max) && { max }),
        says: source.max === undefined ? says : `${says}, at most ${source.max}`,
      },
      says,
      type: source.rows,
    };
  }
  return "a list needs one, values, labels, list or per";
}
