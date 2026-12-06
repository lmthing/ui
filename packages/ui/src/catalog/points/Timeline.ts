import { z } from "zod";
import { text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Timeline`'s points (trial parts T6b). `row` draws one event of a day or a history; it sends nothing (only the
 * hour grid presses its blocks, and the hour grid draws no rows). `header` draws a record history's heading: the
 * record, its reference and where it stands now.
 */
export const timelinePoints = {
  component: "Timeline",
  points: {
    row: {
      scope: "Timeline",
      props: z.strictObject({
        item,
        time: text(12),
        title: text(32),
        meta: text(32).optional(),
        status: text(26).optional(),
        done: z.boolean().optional(),
        tone: z.enum(["neutral", "good", "warn", "bad"]).optional(),
      }),
      events: {},
      applies: { prop: "style", values: ["day", "history"], unset: true },
      samples: [
        { item: "r1", time: "09:15", title: "Clover's key pickup", meta: "North gate", done: true },
        { item: "r2", time: "09:40", title: "Park loop", status: "Delayed by roadworks", tone: "warn" },
      ],
      host: (sample) =>
        itemsHost(
          "items",
          sample,
          pointFields(sample, ["time", "title", "meta", "status", "done", "tone"]),
          (at) => ({ time: `0${at + 7}:00`, title: `Event ${at + 1}` }),
          { style: "day" },
        ),
    },
    header: {
      scope: "Timeline",
      props: z.strictObject({ record: text(48), reference: text(24).optional(), current: text(24) }),
      events: {},
      applies: { prop: "style", values: ["record"], unset: false },
      samples: [
        { record: "Fern fungus inspection", reference: "GH-042", current: "Follow-up booked" },
        { record: "Bike service", current: "Ready" },
      ],
      host: (sample) => ({
        style: "record",
        ...pointFields(sample, ["record", "reference", "current"]),
        items: [{ time: "Mon", title: "Opened" }],
      }),
    },
  },
} as const satisfies PointTable;
