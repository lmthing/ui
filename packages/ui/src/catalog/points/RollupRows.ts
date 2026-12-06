import { z } from "zod";
import { screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `RollupRows`' points (trial parts T6b). `row` draws one rolled-up line with its amount as the component words
 * it; its one event is the row's own press, offered when it opens a screen. `header` draws the metric and the
 * period over the rows; it sends nothing. The total stays the component's own, worked out by code.
 */
export const rollupRowsPoints = {
  component: "RollupRows",
  points: {
    row: {
      scope: "RollupRows",
      props: z.strictObject({
        item,
        label: text(40),
        value: text(32),
        breakdown: text(80).optional(),
        goto: screenId.optional(),
      }),
      events: { press: { part: "root", action: "press", item: true, when: { prop: "goto" } } },
      samples: [
        {
          item: "r1",
          label: "Glasshouse",
          value: "120 L",
          breakdown: "Ferns 80 L, herbs 40 L",
          goto: "glasshouse",
        },
        { item: "r2", label: "Patio", value: "35 L" },
      ],
      host: (sample) =>
        itemsHost(
          "rows",
          sample,
          { label: sample.label, value: 12, ...pointFields(sample, ["breakdown", "goto"]) },
          (at) => ({ label: `Area ${at + 1}`, value: at + 1 }),
          { period: "This week", metric: "Water used", unit: "L" },
        ),
    },
    header: {
      scope: "RollupRows",
      props: z.strictObject({ metric: text(28), period: text(28) }),
      events: {},
      samples: [{ metric: "Water used", period: "This week" }],
      host: (sample) => ({
        ...pointFields(sample, ["metric", "period"]),
        unit: "L",
        rows: [{ label: "Patio", value: 35 }],
      }),
    },
  },
} as const satisfies PointTable;
