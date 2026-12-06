import type { z } from "zod";

/**
 * How an extension sends one event: an action the host component already declares on one of its parts (the
 * item's part when `item`), offered only when the named prop is set (and equals `equals`). A new action is a
 * reviewed change to the component, never an extension's (spec "Behaviour, three tiers").
 */
export type PointEvent = {
  part: string;
  action: string;
  item: boolean;
  when: { prop: string; equals?: string };
};

/** One extension point: the props an extension is given, the events it may send, and samples to draw it with. */
export type ExtensionPoint = {
  /** The component whose part scope the extension is drawn in, so its presses are that component's own. */
  scope: string;
  props: z.ZodObject;
  events: Readonly<Record<string, PointEvent>>;
  samples: readonly Readonly<Record<string, unknown>>[];
};

/**
 * One file's points: the component they belong to (a catalog id, or `collection` for the host lines every paged
 * collection has) and its points by name. `table.ts` is generated from every `<name>Points` export in this folder.
 */
export type PointTable = { component: string; points: Readonly<Record<string, ExtensionPoint>> };
