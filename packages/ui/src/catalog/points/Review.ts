import { z } from "zod";
import { isoDate, photo, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Review`'s points (trial parts T6b). `row` draws one review of a list. Its events are the review's own: `reply`
 * (the reply press, always offered in a list) and `spoiler` (the review's root toggle, offered when it hides a
 * spoiler); whether a spoiler is open (`expanded`) is the host's runtime value. `header` draws a summary: the
 * average, the count and, unless brief, the count for each star from one to five; it sends nothing.
 */
export const reviewPoints = {
  component: "Review",
  points: {
    row: {
      scope: "Review",
      props: z.strictObject({
        item,
        name: text(24),
        stars: z.int().min(1).max(5),
        date: isoDate,
        text: text(240),
        reply: text(160).optional(),
        photos: z.array(photo).min(1).max(3).optional(),
        fitScale: z.int().min(1).max(5).optional(),
        verified: z.boolean().optional(),
        spoiler: z.boolean().optional(),
        expanded: z.boolean().optional(),
      }),
      events: {
        reply: { part: "reply", action: "press", item: true },
        spoiler: { part: "root", action: "toggle", item: true, when: { prop: "spoiler" } },
      },
      applies: { prop: "style", values: ["list"], unset: false },
      samples: [
        {
          item: "r1",
          name: "Anna",
          stars: 5,
          date: "2026-11-20",
          text: "Clover came back happy.",
          verified: true,
        },
        {
          item: "r2",
          name: "Ben",
          stars: 4,
          date: "2026-11-18",
          text: "The ending of the walk was a surprise.",
          spoiler: true,
        },
      ],
      host: (sample) =>
        itemsHost(
          "reviews",
          sample,
          pointFields(sample, [
            "name",
            "stars",
            "date",
            "text",
            "reply",
            "photos",
            "fitScale",
            "verified",
            "spoiler",
          ]),
          (at) => ({ name: `Client ${at + 1}`, stars: 4, date: "2026-11-01", text: "Good walk." }),
          { style: "list" },
        ),
    },
    header: {
      scope: "Review",
      props: z.strictObject({
        average: z.number().min(0).max(5),
        count: z.int().min(0),
        bars: z.array(z.number().min(0)).min(5).max(5).optional(),
      }),
      events: {},
      applies: { prop: "style", values: ["summary"], unset: true },
      samples: [
        { average: 4.6, count: 38, bars: [1, 0, 2, 8, 27] },
        { average: 4, count: 3 },
      ],
      host: (sample) => ({
        average: sample.average,
        count: sample.count,
        bars: sample.bars ?? [0, 0, 0, 1, 2],
        ...(sample.bars === undefined && { detail: "brief" }),
      }),
    },
  },
} as const satisfies PointTable;
