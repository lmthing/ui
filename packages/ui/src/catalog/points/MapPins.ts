import { z } from "zod";
import { screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `MapPins`' point (trial parts T6b): `row` draws one place in the numbered list under the map (`number` matches
 * its marker). Its one event is the row's own press, offered when it opens a screen. The markers on the map are
 * placed by the map service and drawn by the kit's map tile, so they are not a point.
 */
export const mapPinsPoints = {
  component: "MapPins",
  points: {
    row: {
      scope: "MapPins",
      props: z.strictObject({
        item,
        number: z.int().min(1).max(5),
        label: text(24),
        tone: z.enum(["neutral", "good", "warn", "bad"]).optional(),
        mark: z.enum(["none", "highlight", "muted", "new"]).optional(),
        selected: z.boolean().optional(),
        goto: screenId.optional(),
      }),
      events: { press: { part: "root", action: "press", item: true, when: { prop: "goto" } } },
      samples: [
        { item: "r1", number: 1, label: "Riverside gate", goto: "riverside" },
        { item: "r2", number: 2, label: "North lockbox", tone: "warn", selected: true },
      ],
      host: (sample) => {
        const index = Number(String(sample.item).slice(1));
        return itemsHost(
          "pins",
          sample,
          pointFields(sample, ["label", "tone", "mark", "goto"]),
          (at) => ({ label: `Place ${at + 1}` }),
          sample.selected === true ? { selected: index - 1 } : {},
        );
      },
    },
  },
} as const satisfies PointTable;
