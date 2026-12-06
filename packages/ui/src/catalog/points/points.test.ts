import { expect, it } from "vitest";
import { z } from "zod";
import {
  collectionPoints,
  extensionPoints,
  fillsProblem,
  fillsSchema,
  listPoints,
  pointApplies,
  pointOf,
  pointTables,
  pointPropsJson,
} from "./index";
import * as points from "./index";

it("declares List's row and the collection's host-line points, with closed events", () => {
  expect(Object.keys(listPoints.points)).toEqual(["row"]);
  expect(Object.keys(collectionPoints.points).sort()).toEqual(["empty", "heading", "pager"]);
  expect(Object.keys(collectionPoints.points.pager.events).sort()).toEqual(["next", "previous"]);
  expect(collectionPoints.points.heading.events.link).toMatchObject({ part: "link", action: "press" });
  expect(collectionPoints.points.empty.events).toEqual({});
  expect(Object.keys(extensionPoints)).toEqual(expect.arrayContaining(["List", "collection"]));
});

it("exports each component's points as <component>Points, the name the purity rule allows", () => {
  const exported: Record<string, unknown> = { ...points };
  for (const table of pointTables)
    expect(exported[`${table.component[0]!.toLowerCase()}${table.component.slice(1)}Points`]).toBe(table);
});

it("gates a point to the host styles it applies in", () => {
  const row = pointOf("People", "row")!;
  expect(pointApplies(row, {})).toBe(true);
  expect(pointApplies(row, { style: "stack" })).toBe(false);
  expect(pointApplies(pointOf("Timeline", "header")!, {})).toBe(false);
  expect(pointApplies(pointOf("Timeline", "header")!, { style: "record" })).toBe(true);
  expect(pointApplies(pointOf("KeyValue", "row")!, { masked: true })).toBe(false);
  expect(pointApplies(pointOf("Stats", "tile")!, { arrange: "rows" })).toBe(true);
});

it("gives every point samples its props accept", () => {
  for (const table of Object.values(extensionPoints))
    for (const point of Object.values(table))
      for (const sample of point.samples) expect(point.props.safeParse(sample).success).toBe(true);
});

it("reads a fill only for a declared component, point and events", () => {
  expect(fillsSchema.safeParse({ component: "collection", point: "pager", events: ["next"] }).success).toBe(
    true,
  );
  expect(fillsSchema.safeParse({ component: "collection", point: "pager", events: ["press"] }).success).toBe(
    false,
  );
  expect(fillsSchema.safeParse({ component: "List", point: "pager", events: [] }).success).toBe(false);
  expect(fillsSchema.safeParse({ component: "Card", point: "row", events: [] }).success).toBe(false);
  expect(fillsSchema.safeParse({ component: "List", point: "row", events: ["press", "press"] }).success).toBe(
    false,
  );
  expect(pointOf("List", "constructor")).toBeUndefined();
  expect(pointOf("toString", "row")).toBeUndefined();
});

it("takes an extension's props only when they are the point's props exactly", () => {
  const fills = { component: "collection", point: "pager", events: ["next"] };
  const props = pointPropsJson("collection", "pager")!;
  expect(fillsProblem({ meta: { fills }, props })).toBeUndefined();
  const other = z.toJSONSchema(z.strictObject({ label: z.string() }), { io: "input" }) as Record<
    string,
    unknown
  >;
  expect(fillsProblem({ meta: { fills }, props: other })).toMatch(/exactly the point's props/u);
  expect(fillsProblem({ meta: {}, props: other })).toBeUndefined();
});
