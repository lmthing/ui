import { z } from "zod";
import { text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Stats`' point (trial parts T6b): `tile` draws one figure with its label. Tiles send nothing; the figures are
 * worked out by code, and the period line stays the component's own.
 */
export const statsPoints = {
  component: "Stats",
  points: {
    tile: {
      scope: "Stats",
      props: z.strictObject({
        item,
        label: text(20),
        value: text(8),
        unit: text(8).optional(),
        trend: z.enum(["up", "down", "flat"]).optional(),
      }),
      events: {},
      samples: [
        { item: "r1", label: "Watered", value: "3" },
        { item: "r2", label: "Walk time", value: "4.5", unit: "h", trend: "up" },
      ],
      host: (sample) =>
        itemsHost("tiles", sample, pointFields(sample, ["label", "value", "unit", "trend"]), (at) => ({
          label: `Measure ${at + 1}`,
          value: String(at + 1),
        })),
    },
  },
} as const satisfies PointTable;
