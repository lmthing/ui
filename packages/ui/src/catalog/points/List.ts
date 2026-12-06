import { z } from "zod";
import { screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `List`'s own extension point (trial parts T6): `row` replaces how one row is drawn. Its one event, `press`, is
 * the row's own press (the item's `root`), offered only when the row opens a record (`goto`). The pager, empty
 * state and heading of a List in an app are host lines, so their points are the collection's (`collection.ts`).
 */
export const listPoints = {
  component: "List",
  points: {
    row: {
      scope: "List",
      props: z.strictObject({
        item,
        title: text(28),
        meta: text(36).optional(),
        fact: text(36).optional(),
        badge: text(40).optional(),
        value: text(10).optional(),
        body: text(200).optional(),
        goto: screenId.optional(),
      }),
      events: { press: { part: "root", action: "press", item: true, when: { prop: "goto" } } },
      samples: [
        {
          item: "r1",
          title: "Fern",
          meta: "Bathroom",
          fact: "Water today",
          body: "Likes indirect light and damp soil.",
          goto: "fern",
        },
        { item: "r2", title: "Basil", meta: "Kitchen", badge: "Watered" },
      ],
      // A toggle trail too, so a row extension that presses more than its press is caught.
      host: (sample) =>
        itemsHost(
          "rows",
          sample,
          { title: sample.title, trail: "toggle", ...pointFields(sample, ["goto"]) },
          (at) => ({
            title: `Row ${at + 1}`,
          }),
        ),
    },
  },
} as const satisfies PointTable;
