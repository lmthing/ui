import { z } from "zod";
import { isHostOnlyPart, privateOffer } from "../agent";
import type { Definition } from "../probes";
import type { ActionName, PartActionName } from "../types";
import { schemaInfo, valueKind, type SlotValueKind } from "./graph-slots";

type GraphGesture = "press" | "submit" | "pick" | "type" | "toggle";
type RuntimeGesture = Exclude<
  PartActionName,
  "press" | "send" | "select" | "set" | "type" | "toggle" | "check"
>;
export type CatalogAction = GraphGesture | RuntimeGesture;

type Part = { part: string } & ({ item: "none" } | { item: "each"; collection: string; nested?: string });
/** A repeatable part pattern. The resolved row id comes from the visit, not the Screen template. */
export type CatalogPartRef = Part & { component: string };
type Gate = Readonly<Record<string, string | boolean>>;
type Offer = {
  action: CatalogAction;
  source: PartActionName;
  localOnly: boolean;
  input?: SlotValueKind | "item";
  when?: Gate;
  partWhen?: Gate;
};
type PartMetadata = Part & { actions: readonly Offer[] };
type Actions = Readonly<Record<string, readonly PartActionName[]>>;

const gestures = {
  press: "press",
  send: "submit",
  select: "pick",
  set: "pick",
  type: "type",
  toggle: "toggle",
  check: "toggle",
  increment: "increment",
  decrement: "decrement",
  swipe: "swipe",
  start: "start",
  stop: "stop",
  dismiss: "dismiss",
  play: "play",
  pause: "pause",
  seek: "seek",
  flip: "flip",
  move: "move",
  scan: "scan",
  copy: "copy",
  focus: "focus",
  jump: "jump",
} as const satisfies Record<PartActionName, CatalogAction>;

const graphActions: ReadonlySet<CatalogAction> = new Set<GraphGesture>([
  "press",
  "submit",
  "pick",
  "type",
  "toggle",
]);

function shapeOf(schema: z.core.$ZodType | undefined): Record<string, z.core.$ZodType> | undefined {
  if (!schema) return;
  const { schema: field } = schemaInfo(schema);
  if (field instanceof z.ZodObject) return field.shape as Record<string, z.core.$ZodType>;
  if (field instanceof z.ZodArray) return shapeOf(field.element);
}

function pickInput({ meta, props }: Definition, part: Part, source: "select" | "set"): Offer["input"] {
  const name = part.part;
  const items = meta.items;
  const nested = part.item === "each" && part.nested ? items?.nested?.parts[name] : undefined;
  if (source === "set") {
    const set = part.item === "none" ? meta.set?.[name] : undefined;
    return set?.type === "date" ? "date" : set?.type === "choice" ? "enum-label" : "number";
  }
  // Scale's fixed levels send the addressed integer, not a textual choice label.
  if (meta.id === "Scale" && part.item === "none") return "number";
  if (part.item === "each" && !nested && part.collection !== items?.key) return "item";
  const row = items && shapeOf(props.shape[items.key]);
  const child = items?.nested && shapeOf(row?.[items.nested.key]);
  const key =
    part.item === "none"
      ? (meta.selections?.[name]?.prop ?? meta.select?.prop)
      : items?.pickers?.[name]?.prop;
  const field =
    nested?.action === "select"
      ? child?.[nested.prop]
      : key
        ? part.item === "none"
          ? props.shape[key]
          : row?.[key]
        : undefined;
  if (field) return valueKind(field) ?? "enum-label";
  if (
    nested?.action === "select" ||
    (part.item === "each" && (items?.pickers?.[name] || items?.edits?.[name]?.action === "select"))
  )
    return "enum-label";
  return part.item === "each" ? "item" : "enum-label";
}

/** Enumerate declared controls without evaluating gates against any particular screen. */
export function partsOfDefinition(def: Definition): readonly PartMetadata[] {
  const { meta } = def;
  const result: PartMetadata[] = [];
  function add(
    actions: Actions | undefined,
    ref: Omit<Extract<Part, { item: "each" }>, "part"> | { item: "none" },
    gates = meta.actions?.when,
  ) {
    for (const [part, names] of Object.entries(actions ?? {})) {
      const address = { ...ref, part };
      const offers = names.map((source): Offer => {
        if (!Object.hasOwn(gestures, source))
          throw new Error(`${meta.id}.${part}: unmapped action ${source}`);
        const action = gestures[source];
        const partWhen = gates?.[part];
        const actionWhen = gates?.[`${part}.${source}`];
        const when = actionWhen ?? partWhen;
        const item = ref.item === "each";
        const hostOnly = isHostOnlyPart(meta, part, item);
        const privateControl = Boolean(privateOffer(meta, part, part, source, item));
        const events = item ? meta.localState?.itemEvents : meta.localState?.events;
        const localEvent = events?.includes(`${part}.${source as ActionName}`);
        const input =
          source === "type"
            ? "text"
            : hostOnly && source === "set"
              ? "ref"
              : source === "set" || source === "select"
                ? pickInput(def, address, source)
                : undefined;
        return {
          action,
          source,
          localOnly:
            !!meta.codeOwned || hostOnly || privateControl || !!localEvent || !graphActions.has(action),
          ...(input && { input }),
          ...(when && { when }),
          ...(actionWhen && partWhen && { partWhen }),
        };
      });
      if (offers.length) result.push({ ...address, actions: offers });
    }
  }
  add(meta.actions?.parts, { item: "none" });
  if (meta.actions?.items && !meta.items)
    throw new Error(`${meta.id}: item actions without an item collection`);
  if (meta.items) {
    const { key: collection, nested } = meta.items;
    add(meta.actions?.items, { item: "each", collection });
    if (nested)
      add(Object.fromEntries(Object.entries(nested.parts).map(([part, { action }]) => [part, [action]])), {
        item: "each",
        collection,
        nested: nested.key,
      });
  }
  for (const { key: collection, actions, when } of Object.values(meta.collections ?? {}))
    add(actions, { item: "each", collection }, when ?? {});
  return result;
}
