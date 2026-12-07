import { z } from "zod";
import type { Definition } from "../probes";
import { majorMoneySlots } from "../registry";

/**
 * What a component needs from an app's records (packs are used, decisions 28 and 29), derived from its own props
 * schema and meta, so the need lives with the component and is never hand-copied into the harness:
 * - `rows`: the cells of each row of its item list (`meta.items.key`), when it has one;
 * - `props`: its other top-level data props;
 * - `actions`: the parts it declares actions on, so a host can wire or hold them;
 * - `blocked`: why a host cannot place it from records at all (runtime it owns, host commands, unstated inputs).
 * A cell kind is what a record field must be to fill it; `money` is a number the component shows as currency in
 * major units (`majorMoneySlots`); `other` is a shape a record field cannot state.
 */
export type NeedKind =
  | "text"
  | "id"
  | "integer"
  | "number"
  | "boolean"
  | "enum"
  | "date"
  | "time"
  | "instant"
  | "photo"
  | "money"
  | "other";
export type FieldNeed = {
  name: string;
  required: boolean;
  kind: NeedKind;
  values?: readonly string[];
  min?: number;
  max?: number;
  /** What the value names, when the cell names a person (`meta({ subject: "person" })`): a host binds it only to a
   * person's field, never to another record's title (a roster's attendee is a person, not the class). */
  subject?: "person";
  /** An icon: decoration, not a record fact, so one value may stand for every row. */
  decoration?: true;
};
export type ComponentNeeds = {
  id: string;
  key?: string;
  rows: readonly FieldNeed[];
  props: readonly FieldNeed[];
  /** A nested part uses `collection[].part` when it has no existing indexed item declarations. */
  actions: readonly { part: string; action: string; item: boolean }[];
  blocked: readonly string[];
};

const instantProbe = "2026-11-21T10:00:00-05:00";
const variantAxes = (def: Definition) =>
  new Set([...Object.keys(def.meta.variants ?? {}), ...Object.keys(def.meta.items?.variants ?? {})]);

function unwrap(schema: z.ZodType): z.ZodType {
  if (schema instanceof z.ZodOptional || schema instanceof z.ZodNullable || schema instanceof z.ZodDefault)
    return unwrap(schema.unwrap() as z.ZodType);
  if (schema instanceof z.ZodPipe) return unwrap(schema.in as z.ZodType);
  return schema;
}

function bounds(schema: z.ZodType) {
  const json = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) as Record<string, unknown>;
  const min = json.minimum ?? json.minLength;
  const max = json.maximum ?? json.maxLength;
  return {
    ...(typeof min === "number" && { min }),
    ...(typeof max === "number" && { max }),
  };
}

/** One prop or cell: its kind, whether it may be left off, and its domain. */
export function fieldNeed(name: string, schema: z.ZodType): FieldNeed {
  const raw = unwrap(schema);
  const required = !schema.safeParse(undefined).success;
  const meta = (raw.meta() ?? {}) as { kind?: string; subject?: string };
  let kind: NeedKind = "other";
  let values: readonly string[] | undefined;
  if (raw instanceof z.ZodEnum) {
    kind = "enum";
    values = raw.options.map(String);
  } else if (raw instanceof z.ZodBoolean) kind = "boolean";
  else if (raw instanceof z.ZodNumber) kind = raw.safeParse(0.5).success ? "number" : "integer";
  else if (raw instanceof z.ZodString) {
    if (["photo", "photo_or_image", "image_slot"].includes(meta.kind ?? "")) kind = "photo";
    else if (meta.kind === "date" || meta.kind === "time") kind = meta.kind;
    else if (raw.safeParse(instantProbe).success && !raw.safeParse("Example").success) kind = "instant";
    else if (meta.kind === "text") kind = "text";
    else if (raw.safeParse("item_1").success) kind = "id";
    // A short code (an airport's "LHR"): an id no longer than its schema allows.
    else if (raw.safeParse("ABC").success && !raw.safeParse("Example").success) kind = "id";
  } else if (["photo", "photo_or_image", "image_slot"].includes(meta.kind ?? "")) kind = "photo";
  return {
    name,
    required,
    kind,
    ...(values && { values }),
    ...(meta.subject === "person" && kind === "text" && { subject: "person" as const }),
    ...(meta.kind === "icon" && { decoration: true as const }),
    ...(["integer", "number", "text"].includes(kind) || (kind === "id" && !raw.safeParse("item_1").success)
      ? bounds(raw)
      : {}),
  };
}

function rowShape(schema: z.ZodType | undefined) {
  const array = schema && unwrap(schema);
  let element = array instanceof z.ZodArray ? array.element : undefined;
  if (element instanceof z.ZodPipe) element = element.in;
  return element instanceof z.ZodObject ? (element.shape as Record<string, z.ZodType>) : undefined;
}

const needsCache = new WeakMap<Definition, ComponentNeeds>();

/** The needs of one component; cached per definition. */
export function componentNeeds(def: Definition): ComponentNeeds {
  const cached = needsCache.get(def);
  if (cached) return cached;
  const { meta } = def;
  const shape = (def.props as unknown as { shape?: Record<string, z.ZodType> }).shape ?? {};
  const axes = variantAxes(def);
  const key = meta.items?.key;
  const money = new Set(majorMoneySlots[meta.id] ?? []);
  const asMoney = (need: FieldNeed, path: string): FieldNeed =>
    money.has(path) && (need.kind === "number" || need.kind === "integer")
      ? { ...need, kind: "money" }
      : need;
  const row = key ? rowShape(shape[key]) : undefined;
  const rows = row
    ? Object.entries(row)
        .filter(([name]) => !axes.has(name) && name !== "goto")
        .map(([name, schema]) => asMoney(fieldNeed(name, schema), `${key}[].${name}`))
    : [];
  const props = Object.entries(shape)
    .filter(([name]) => name !== key && !axes.has(name) && !name.startsWith("$"))
    .map(([name, schema]) => asMoney(fieldNeed(name, schema), name));
  const nested = meta.items?.nested;
  const itemActions = Object.entries(meta.actions?.items ?? {}).flatMap(([part, list]) =>
    (list as readonly string[]).map((action) => ({ part, action, item: true })),
  );
  const actions = [
    ...Object.entries(meta.actions?.parts ?? {}).flatMap(([part, list]) =>
      (list as readonly string[]).map((action) => ({ part, action, item: false })),
    ),
    ...itemActions,
    ...(nested
      ? Object.entries(nested.parts).flatMap(([part, { action }]) => {
          // Older components already expose the same controls as indexed item parts.
          const indexed = itemActions.some(
            (item) =>
              item.action === action &&
              item.part.startsWith(`${part}_`) &&
              /^[1-9]\d*$/.test(item.part.slice(part.length + 1)),
          );
          return indexed ? [] : [{ part: `${nested.key}[].${part}`, action, item: true }];
        })
      : []),
  ];
  const blocked = [
    ...(meta.codeOwned ? ["code owned"] : []),
    ...(meta.hostCommands ? ["host commands"] : []),
    ...(meta.recordRuntime ? ["record runtime"] : []),
    ...(meta.dateSpan ? ["date span"] : []),
    ...(meta.items?.visibleWhen || meta.items?.visible === "first" ? ["rows shown one at a time"] : []),
    ...(key && !row ? ["rows are not records"] : []),
    ...[...rows, ...props]
      .filter((need) => need.required && need.kind === "other")
      .map((need) => `unstated input ${need.name}`),
  ];
  const needs: ComponentNeeds = { id: meta.id, ...(row && key && { key }), rows, props, actions, blocked };
  needsCache.set(def, needs);
  return needs;
}
