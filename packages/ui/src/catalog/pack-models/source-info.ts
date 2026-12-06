import type { ModelField, PackModel, Source } from "./model-schema";
import { resolvePath } from "./bind-props";

/** What a scalar source gives a component: its kind and domain, as far as code can know it without records. */
export type SourceInfo = {
  kind: ModelField["kind"] | "id" | "goto" | "words" | "list-enum" | "list-text" | "list-photo";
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
      kind: "date",
      required: true,
      says: `the day shown (today ${source.today >= 0 ? "+" : ""}${source.today})`,
    };
  if ("one" in source) {
    const found = resolvePath(model, type, source.one);
    const kind = found?.field.kind;
    if (!found || (kind !== "text" && kind !== "enum" && kind !== "photo"))
      return `${source.one} on ${type} is not text, a choice or a photo`;
    const info = fieldInfo(found.field, found.via.length === 0, `[${type}.${source.one}]`);
    return { ...info, kind: kind === "text" ? "list-text" : kind === "enum" ? "list-enum" : "list-photo" };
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
  if ("values" in source || "labels" in source) {
    const path = "values" in source ? source.values : source.labels;
    const found = resolvePath(model, type, path);
    if (found?.field.kind !== "enum") return `${path} on ${type} is not a choice`;
    return "values" in source
      ? {
          kind: "list-enum",
          required: true,
          values: found.field.values.map(({ value }) => value),
          says: `the values of ${path}`,
        }
      : {
          kind: "list-text",
          required: true,
          maxLength: longest(found.field.values.map(({ label }) => label)),
          says: `the words of ${path}`,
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
