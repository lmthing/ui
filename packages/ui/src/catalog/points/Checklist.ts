import { z } from "zod";
import { text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Checklist`'s point (trial parts T6b): `row` draws one task with its check. Its one event is the check's own
 * `check`, always offered. `done` is the live value the host keeps (a tick lands at once and is undone by the
 * host if it fails), so an extension draws it and never holds it.
 */
export const checklistPoints = {
  component: "Checklist",
  points: {
    row: {
      scope: "Checklist",
      props: z.strictObject({
        item,
        text: text(36),
        done: z.boolean(),
        meta: text(24).optional(),
        mark: z.enum(["none", "highlight"]).optional(),
      }),
      events: { check: { part: "check", action: "check", item: true } },
      samples: [
        { item: "r1", text: "Water the fern", done: false, meta: "Bathroom" },
        { item: "r2", text: "Pack a water bowl", done: true, mark: "highlight" },
      ],
      host: (sample) =>
        itemsHost("items", sample, pointFields(sample, ["text", "done", "meta", "mark"]), (at) => ({
          text: `Task ${at + 1}`,
        })),
    },
  },
} as const satisfies PointTable;
