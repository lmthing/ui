import { expect, it } from "vitest";
import { z } from "zod";
import {
  collectionPoints,
  extensionPoints,
  fillsProblem,
  fillsSchema,
  listPoints,
  pointOf,
  pointPropsJson,
} from "./index";

it("declares List's row and the collection's host-line points, with closed events", () => {
  expect(Object.keys(listPoints.points)).toEqual(["row"]);
  expect(Object.keys(collectionPoints.points).sort()).toEqual(["empty", "heading", "pager"]);
  expect(Object.keys(collectionPoints.points.pager.events).sort()).toEqual(["next", "previous"]);
  expect(collectionPoints.points.heading.events.link).toMatchObject({ part: "link", action: "press" });
  expect(collectionPoints.points.empty.events).toEqual({});
  expect(Object.keys(extensionPoints).sort()).toEqual(["List", "collection"]);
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
