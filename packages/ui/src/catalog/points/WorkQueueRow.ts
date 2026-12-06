import { z } from "zod";
import { screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `WorkQueueRow`'s point (trial parts T6b): `row` draws one piece of work. Its one event is the row's own action
 * press, offered when the row has an action that opens a screen.
 */
export const workQueueRowPoints = {
  component: "WorkQueueRow",
  points: {
    row: {
      scope: "WorkQueueRow",
      props: z.strictObject({
        item,
        title: text(40),
        recordRef: text(20),
        status: text(20),
        owner: text(32).optional(),
        due: text(32).optional(),
        priority: z.enum(["normal", "high", "urgent"]),
        action: text(24).optional(),
        goto: screenId.optional(),
      }),
      events: { action: { part: "action", action: "press", item: true, when: { prop: "goto" } } },
      samples: [
        {
          item: "r1",
          title: "Swap the derailleur cage",
          recordRef: "LC-104",
          status: "Waiting",
          priority: "high",
          action: "Open",
          goto: "job",
        },
        {
          item: "r2",
          title: "Order brake pads",
          recordRef: "LC-105",
          status: "New",
          priority: "normal",
          due: "Friday",
        },
      ],
      host: (sample) =>
        itemsHost(
          "rows",
          sample,
          pointFields(sample, ["title", "recordRef", "status", "owner", "due", "priority", "action", "goto"]),
          (at) => ({ title: `Job ${at + 1}`, recordRef: `J-${at + 1}`, status: "New" }),
        ),
    },
  },
} as const satisfies PointTable;
