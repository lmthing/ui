import { z } from "zod";
import { fieldNeed, type FieldNeed } from "../needs";
import type { Definition } from "../probes";
import { majorMoneySlots } from "../registry";

/**
 * What a component needs, all the way down: `catalog/needs` gives the scalar props and row cells; this follows
 * nested lists too (Agenda's days and their events, a work order's tasks), so each part of a nested input can be
 * bound to a model field. A scalar node is exactly a `FieldNeed`.
 */
/** A scalar need; `month` is a year and month (`2026-11`), which `catalog/needs` states as `other`. */
export type ScalarNeed = Omit<FieldNeed, "kind"> & { kind: FieldNeed["kind"] | "month" };
export type NeedNode =
  | ({ node: "scalar" } & ScalarNeed)
  | {
      node: "rows";
      name: string;
      required: boolean;
      min: number;
      max: number;
      cells: Record<string, NeedNode>;
    }
  | { node: "list"; name: string; required: boolean; min: number; max: number; item: ScalarNeed }
  /** A list of lists of plain values (a heatmap's weeks of days): `inner` bounds each inner list. */
  | {
      node: "grid";
      name: string;
      required: boolean;
      min: number;
      max: number;
      inner: { min: number; max: number };
      item: ScalarNeed;
    }
  | { node: "object"; name: string; required: boolean; fields: Record<string, NeedNode> };

function unwrap(schema: z.ZodType): z.ZodType {
  if (schema instanceof z.ZodOptional || schema instanceof z.ZodNullable || schema instanceof z.ZodDefault)
    return unwrap(schema.unwrap() as z.ZodType);
  if (schema instanceof z.ZodPipe) return unwrap(schema.in as z.ZodType);
  return schema;
}

function arrayBounds(schema: z.ZodArray) {
  const json = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) as Record<string, unknown>;
  return {
    min: typeof json.minItems === "number" ? json.minItems : 0,
    max: typeof json.maxItems === "number" ? json.maxItems : Number.MAX_SAFE_INTEGER,
  };
}

function needNode(
  name: string,
  schema: z.ZodType,
  path: string,
  money: ReadonlySet<string>,
  skip: Set<string>,
): NeedNode {
  const raw = unwrap(schema);
  const required = !schema.safeParse(undefined).success;
  if (raw instanceof z.ZodArray) {
    const element = unwrap(raw.element as z.ZodType);
    const bounds = arrayBounds(raw);
    if (element instanceof z.ZodObject) {
      const cells = Object.fromEntries(
        Object.entries(element.shape as Record<string, z.ZodType>)
          .filter(([cell]) => !skip.has(cell))
          .map(([cell, inner]) => [cell, needNode(cell, inner, `${path}[].${cell}`, money, skip)]),
      );
      return { node: "rows", name, required, ...bounds, cells };
    }
    if (element instanceof z.ZodArray)
      return {
        node: "grid",
        name,
        required,
        ...bounds,
        inner: arrayBounds(element),
        item: clockOrDay(fieldNeed(name, element.element as z.ZodType), unwrap(element.element as z.ZodType)),
      };
    return {
      node: "list",
      name,
      required,
      ...bounds,
      item: clockOrDay(fieldNeed(name, raw.element as z.ZodType), element),
    };
  }
  if (raw instanceof z.ZodObject) {
    const fields = Object.fromEntries(
      Object.entries(raw.shape as Record<string, z.ZodType>).map(([key, inner]) => [
        key,
        needNode(key, inner, `${path}.${key}`, money, skip),
      ]),
    );
    return { node: "object", name, required, fields };
  }
  const need = clockOrDay(fieldNeed(name, schema), raw);
  const isMoney = money.has(path) && (need.kind === "number" || need.kind === "integer");
  return { node: "scalar", ...need, ...(isMoney && { kind: "money" as const }) };
}

/** A text input that takes only a clock ("09:30"), a day ("2026-11-21") or a month ("2026-11") is a time, a date
 * or a month. */
function clockOrDay(need: FieldNeed, raw: z.ZodType): ScalarNeed {
  if (need.kind !== "text" && need.kind !== "id" && need.kind !== "other") return need;
  // A short text ("Q1", a bus line "N7") takes words too, so it stays text however few characters it allows.
  if (!(raw instanceof z.ZodString) || raw.safeParse("Example").success || raw.safeParse("Q1").success)
    return need;
  if (raw.safeParse("09:30").success) return { ...need, kind: "time" };
  if (raw.safeParse("2026-11-21").success) return { ...need, kind: "date" };
  if (raw.safeParse("2026-11").success && !raw.safeParse("2026-13").success)
    return { ...need, kind: "month" };
  return need;
}

/** Every data input of a component (variant axes left out: they are looks), as a tree. */
export function needTree(def: Definition): Record<string, NeedNode> {
  const shape = (def.props as unknown as { shape?: Record<string, z.ZodType> }).shape ?? {};
  const skip = new Set([
    ...Object.keys(def.meta.variants ?? {}),
    ...Object.keys(def.meta.items?.variants ?? {}),
  ]);
  const money = new Set(majorMoneySlots[def.meta.id] ?? []);
  return Object.fromEntries(
    Object.entries(shape)
      .filter(([name]) => !skip.has(name) && !name.startsWith("$"))
      .map(([name, schema]) => [name, needNode(name, schema, name, money, skip)]),
  );
}

/** The variant axes a placement may fix (looks, never facts). */
export function lookAxes(def: Definition): ReadonlySet<string> {
  return new Set([...Object.keys(def.meta.variants ?? {}), ...Object.keys(def.meta.items?.variants ?? {})]);
}
