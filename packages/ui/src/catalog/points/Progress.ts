import { z } from "zod";
import { screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Progress`' point (trial parts T6b): `bar` draws one goal as the component has worked it out: its label, the
 * amount line, how full it is (`ratio`, above 1 past the target), the meter's tone and the lines under it. Its
 * one event is the goal's own press, offered when it opens a screen. A ring is one goal drawn as one piece, so
 * the point applies to the bars style only.
 */
export const progressPoints = {
  component: "Progress",
  points: {
    bar: {
      scope: "Progress",
      props: z.strictObject({
        item,
        label: text(24),
        amount: text(48),
        ratio: z.number().min(0),
        tone: z.enum(["accent", "warn", "good", "bad"]),
        over: text(60).optional(),
        deadline: text(80).optional(),
        goto: screenId.optional(),
      }),
      events: { press: { part: "root", action: "press", item: true, when: { prop: "goto" } } },
      applies: { prop: "style", values: ["bars"], unset: true },
      samples: [
        { item: "r1", label: "Watered this week", amount: "3 of 5 plants", ratio: 0.6, tone: "accent" },
        {
          item: "r2",
          label: "Hours walked",
          amount: "22 of 20 h",
          ratio: 1.1,
          tone: "warn",
          over: "2 h over target",
          goto: "hours",
        },
      ],
      host: (sample) =>
        itemsHost(
          "bars",
          sample,
          { label: sample.label, value: 3, of: 5, unit: "plants", ...pointFields(sample, ["goto"]) },
          (at) => ({ label: `Goal ${at + 1}`, value: 1, of: 4 }),
        ),
    },
  },
} as const satisfies PointTable;
