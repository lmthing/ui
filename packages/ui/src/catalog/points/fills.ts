import { z } from "zod";
import type { ExtensionPoint } from "./point";
import { pointTables } from "./table";

/**
 * Every component that names extension points (trial parts T6), by catalog id, plus `collection` (the host lines
 * of every collection). Read from the generated `table.ts`, so a new component's points are one new file.
 */
export const extensionPoints: Readonly<Record<string, Readonly<Record<string, ExtensionPoint>>>> =
  Object.fromEntries(pointTables.map(({ component, points }) => [component, points]));
export const pointComponents: readonly string[] = pointTables.map(({ component }) => component);

/** The declared point, or nothing for a component or point that has none. */
export function pointOf(component: string, point: string): ExtensionPoint | undefined {
  if (!Object.hasOwn(extensionPoints, component)) return undefined;
  const points = extensionPoints[component]!;
  return Object.hasOwn(points, point) ? points[point] : undefined;
}

/**
 * Whether a point applies to a host drawn with these props (trial parts T6b): always, unless the point names the
 * styles it applies in (`applies`), as a People stack or a Progress ring draws no rows.
 */
export function pointApplies(found: ExtensionPoint, props: Readonly<Record<string, unknown>>): boolean {
  if (!found.applies) return true;
  const { prop, values, unset } = found.applies;
  const value = Object.hasOwn(props, prop) ? props[prop] : undefined;
  return value === undefined ? unset : values.includes(value as string | boolean);
}

/**
 * What an extension's meta says it fills: the component, the point and the events it sends (a subset of the
 * point's). An extension is a trial part with this field; it is never a component a line can name.
 */
export const fillsSchema = z
  .strictObject({
    component: z.string().regex(/^[A-Za-z][A-Za-z0-9]{1,39}$/u),
    point: z.string().regex(/^[a-z]{1,24}$/u),
    events: z.array(z.string().regex(/^[a-z]{1,24}$/u)).max(4),
  })
  .refine(({ component, point, events }) => {
    const found = pointOf(component, point);
    return (
      found !== undefined &&
      new Set(events).size === events.length &&
      events.every((event) => Object.hasOwn(found.events, event))
    );
  }, "An extension fills a declared point and sends only that point's events");
export type Fills = z.infer<typeof fillsSchema>;

/** The point's props as JSON Schema, exactly as a built extension carries them. */
export function pointPropsJson(component: string, point: string) {
  const found = pointOf(component, point);
  return found
    ? (z.toJSONSchema(found.props, { io: "input", target: "draft-2020-12" }) as Record<string, unknown>)
    : undefined;
}

/**
 * Why an extension's data does not fit the point it names, or nothing: its props must be the point's props
 * exactly, so the host, the validator and the contract tests read one shape.
 */
export function fillsProblem({
  meta,
  props,
}: {
  meta: { fills?: Fills | undefined };
  props: Record<string, unknown>;
}): string | undefined {
  if (!meta.fills) return undefined;
  const expected = pointPropsJson(meta.fills.component, meta.fills.point);
  if (!expected) return `${meta.fills.component} has no point ${meta.fills.point}`;
  return sameJson(expected, props)
    ? undefined
    : `An extension at ${meta.fills.component}.${meta.fills.point} takes exactly the point's props`;
}

/** Two JSON values are equal whatever their object key order. */
function sameJson(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) || Array.isArray(b))
    return (
      Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => sameJson(x, b[i]))
    );
  if (a && b && typeof a === "object" && typeof b === "object") {
    const left = Object.entries(a).filter(([, value]) => value !== undefined);
    const right = new Map(Object.entries(b).filter(([, value]) => value !== undefined));
    return (
      left.length === right.size &&
      left.every(([key, value]) => right.has(key) && sameJson(value, right.get(key)))
    );
  }
  return a === b;
}
