import { z } from "zod";
import { icon, screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Bars`' points (trial parts T6b). `header` draws the title, the line under it and the total, as text the
 * component has already worked out; it sends nothing. `row` draws one entry of a share's legend (label, value
 * and its share as a percent); its one event is the entry's own press, offered when it opens a screen. Columns
 * are drawn to one scale by the kit, so they are not a point: `row` applies to the share style only.
 */
export const barsPoints = {
  component: "Bars",
  points: {
    header: {
      scope: "Bars",
      props: z.strictObject({ title: text(32), status: text(60).optional(), total: text(24).optional() }),
      events: {},
      samples: [
        { title: "Weekly walks", status: "Busier than usual", total: "23 walks" },
        { title: "Water used" },
      ],
      host: (sample) => ({
        title: sample.title,
        ...pointFields(sample, ["status"]),
        ...(sample.total === undefined && { detail: "brief" }),
        points: [
          { label: "Mon", value: 3 },
          { label: "Tue", value: 5 },
        ],
      }),
    },
    row: {
      scope: "Bars",
      props: z.strictObject({
        item,
        label: text(16),
        value: z.number().min(0),
        percent: text(8),
        icon: icon.optional(),
        goto: screenId.optional(),
      }),
      events: { press: { part: "root", action: "press", item: true, when: { prop: "goto" } } },
      applies: { prop: "style", values: ["share"], unset: false },
      samples: [
        { item: "r1", label: "Park", value: 15, percent: "37.5%", icon: "tree", goto: "park" },
        { item: "r2", label: "River", value: 25, percent: "62.5%" },
      ],
      host: (sample) =>
        itemsHost(
          "points",
          sample,
          pointFields(sample, ["label", "value", "icon", "goto"]),
          (at) => ({ label: `Part ${at + 1}`, value: 10 }),
          { style: "share", title: "Where we walked" },
          2,
        ),
    },
  },
} as const satisfies PointTable;
