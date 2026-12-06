import { z } from "zod";
import { text } from "../props";
import { pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Calendar`'s point (trial parts T6b): `cell` draws one day of the grid: its number as the component words it
 * (`label`), its spoken name, whether it is the chosen day and its mark. Its one event is the day's own `choose`
 * (the root select). A check-in and check-out range is worked out by code, so the point applies only when `range`
 * is not set.
 */
export const calendarPoints = {
  component: "Calendar",
  points: {
    cell: {
      scope: "Calendar",
      props: z.strictObject({
        item,
        day: z.int().min(1).max(31),
        label: text(4),
        name: text(60),
        selected: z.boolean(),
        mark: z.enum(["neutral", "good", "warn", "bad"]).optional(),
      }),
      events: { choose: { part: "root", action: "select", item: true } },
      applies: { prop: "range", values: [false], unset: true },
      // A month view with nothing marked lists every day, so a sample's item is its day (`r12` is the 12th).
      samples: [
        { item: "r12", day: 12, label: "12", name: "June 12", selected: true, mark: "good" },
        { item: "r3", day: 3, label: "3", name: "June 3", selected: false },
      ],
      host: (sample) => ({
        style: "month",
        month: "June",
        days: 30,
        marked: sample.mark ? [{ day: sample.day, tone: sample.mark }] : [],
        ...(sample.selected === true && { selected: sample.day }),
      }),
    },
  },
} as const satisfies PointTable;
