import { z } from "zod";
import type { Definition } from "../probes";
import { majorMoneySlots } from "./graph-money-slots";

export type SlotValueKind =
  "text" | "number" | "money" | "date" | "instant" | "enum-label" | "ref" | "boolean";
type Field = { nullable: boolean; optional: boolean } & (
  | { kind: Exclude<SlotValueKind, "money" | "enum-label"> }
  | { kind: "enum-label"; values: readonly (string | number)[] }
  | { kind: "money"; units: "major" }
);
type Slot = { path: readonly string[] } & (
  Field | { kind: "rows"; nullable: boolean; optional: boolean; fields: Readonly<Record<string, Field>> }
);

/** An instance id in the Screen's lines (not a catalog component name) plus a slot from slotsOf. */
export type CatalogSlot = Slot & { component: string };

export function schemaInfo(input: z.core.$ZodType) {
  let schema = input;
  let metadata: z.core.GlobalMeta | undefined;
  let nullable = false;
  let optional = false;
  while (true) {
    metadata ??= z.globalRegistry.get(schema);
    if (schema instanceof z.ZodNullable) nullable = true;
    else if (
      schema instanceof z.ZodOptional ||
      schema instanceof z.ZodDefault ||
      schema instanceof z.ZodPrefault
    )
      optional = true;
    else if (schema instanceof z.ZodCatch) {
      schema = schema.unwrap();
      continue;
    } else if (schema instanceof z.ZodPipe) {
      schema = schema.in;
      continue;
    } else return { schema, metadata, nullable, optional };
    schema = schema.unwrap();
  }
}

// Strict Writer schemas use a plain pattern for offset instants instead of emitting `format: date-time`.
const isoInstantPatterns = new Set([
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.source,
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.source,
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/.source,
]);

export function valueKind(schema: z.core.$ZodType): Exclude<SlotValueKind, "money"> | undefined {
  const { schema: field, metadata } = schemaInfo(schema);
  if (metadata?.variantAxis) return;
  switch (metadata?.kind) {
    case "icon":
    case "swatch":
    case "screen_id":
    case "secret":
    case "private_file":
      return;
    case "date":
      return "date";
    case "ref":
    case "photo":
    case "photo_or_image":
    case "media":
    case "id":
    case "record_id":
      return "ref";
  }
  if (field instanceof z.ZodISODate) return "date";
  if (field instanceof z.ZodISODateTime) return "instant";
  if (field instanceof z.ZodEnum) return "enum-label";
  if (field instanceof z.ZodBoolean) return "boolean";
  if (field instanceof z.ZodNumber) return "number";
  if (field instanceof z.ZodString) {
    const isInstant = field.def.checks?.some((check) => {
      const { pattern } = check._zod.def as { pattern?: RegExp };
      return !!pattern && isoInstantPatterns.has(pattern.source);
    });
    return isInstant ? "instant" : "text";
  }
}

/** Return bindable wire paths, not fields introduced by a renderer or runtime projection. */
export function slotsOfDefinition({ meta, props }: Definition): readonly Slot[] {
  const money = new Set(majorMoneySlots[meta.id]);
  const secretRows = new Set(
    [...(meta.items?.readSecrets?.fields ?? []), ...(meta.items?.revealSecrets?.fields ?? [])].map(
      (key) => `${meta.items!.key}[].${key}`,
    ),
  );
  const slots: Slot[] = [];
  function walk(
    object: z.ZodObject,
    prefix: readonly string[],
    packed: string,
    rows?: Record<string, Field>,
    parentOptional = false,
    parentNullable = false,
  ) {
    for (const [key, input] of Object.entries<z.ZodType>(object.shape)) {
      if (key === "style") continue;
      const path = [...prefix, key];
      const wirePath = packed + key;
      if (secretRows.has(wirePath)) continue;
      const info = schemaInfo(input);
      const optional = parentOptional || info.optional;
      const nullable = parentNullable || info.nullable;
      const { schema } = info;
      const kind = valueKind(input);
      if (kind) {
        const moneyValue = money.delete(wirePath);
        if (moneyValue && kind !== "number")
          throw new Error(`${meta.id}.${wirePath}: money slot must accept numbers`);
        const domain =
          schema instanceof z.ZodEnum && kind === "enum-label"
            ? ({ kind, values: schema.options } as const)
            : moneyValue
              ? ({ kind: "money", units: "major" } as const)
              : { kind: kind as Exclude<typeof kind, "enum-label"> };
        const field: Field = { ...domain, nullable, optional };
        if (rows) rows[path.join(".")] = field;
        else slots.push({ path, ...field });
      } else if (schema instanceof z.ZodObject && !info.metadata?.kind)
        walk(schema, path, `${wirePath}.`, rows, optional, nullable);
      else if (!rows && schema instanceof z.ZodArray) {
        const item = schemaInfo(schema.element).schema;
        if (!(item instanceof z.ZodObject)) continue;
        const fields: Record<string, Field> = {};
        walk(item, [], `${wirePath}[].`, fields);
        if (Object.keys(fields).length) slots.push({ path, kind: "rows", fields, nullable, optional });
      }
    }
  }
  walk(props, [], "");
  if (money.size) throw new Error(`${meta.id}: unknown money slots ${[...money].join(", ")}`);
  return slots;
}
