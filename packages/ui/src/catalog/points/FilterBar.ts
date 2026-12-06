import { z } from "zod";
import { text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `FilterBar`'s point (trial parts T6b): `filter` draws one filter: its label, its options and the option set now
 * (`value`). Its one event is the filter's own `pick` (the root select, with an option as the value). Whether a
 * picker is open is the extension's own contained state; the search field, the count and the clear button stay
 * the component's.
 */
export const filterBarPoints = {
  component: "FilterBar",
  points: {
    filter: {
      scope: "FilterBar",
      props: z.strictObject({
        item,
        label: text(14),
        options: z.array(text(16)).min(2).max(8),
        value: text(16).optional(),
      }),
      events: { pick: { part: "root", action: "select", item: true } },
      samples: [
        { item: "r1", label: "Room", options: ["Kitchen", "Bathroom", "Bedroom"], value: "Kitchen" },
        { item: "r2", label: "Light", options: ["Bright", "Shade"] },
      ],
      host: (sample) =>
        itemsHost(
          "filters",
          sample,
          pointFields(sample, ["label", "options", "value"]),
          (at) => ({ label: `Filter ${at + 1}`, options: ["Yes", "No"] }),
          { hint: "Search plants" },
        ),
    },
  },
} as const satisfies PointTable;
