import { z } from "zod";
import { screenId, text } from "../props";
import type { PointTable } from "./point";

/**
 * Points every collection line has (trial parts T6), because the app draws them as host lines of their own: the
 * page buttons (`Button` lines with `pageFor`, one per direction), the empty state (an `Empty` line with
 * `emptyFor`) and the heading (a `SectionTitle` line with `labelFor`). An extension is placed on the collection
 * line and drawn in each host line's place, in that line's part scope, so its presses are the host line's own.
 */
export const collectionPoints = {
  component: "collection",
  points: {
    pager: {
      scope: "Button",
      props: z.strictObject({ direction: z.enum(["previous", "next"]), label: text(40) }),
      events: {
        previous: {
          part: "root",
          action: "press",
          item: false,
          when: { prop: "direction", equals: "previous" },
        },
        next: { part: "root", action: "press", item: false, when: { prop: "direction", equals: "next" } },
      },
      samples: [
        { direction: "previous", label: "Previous" },
        { direction: "next", label: "Next" },
      ],
      host: (sample) => ({ label: sample.label, emphasis: "quiet" }),
    },
    empty: {
      scope: "Empty",
      props: z.strictObject({ title: text(40), sub: text(100).optional() }),
      events: {},
      samples: [
        { title: "No plants yet", sub: "Added plants will appear here." },
        { title: "No walks today" },
      ],
      // The host line's own props are the point's props for the empty state and the heading.
      host: (sample) => ({ ...sample }),
    },
    heading: {
      scope: "SectionTitle",
      props: z.strictObject({
        text: text(32),
        link: z.strictObject({ label: text(16), goto: screenId.optional() }).optional(),
      }),
      events: { link: { part: "link", action: "press", item: false, when: { prop: "link" } } },
      samples: [
        { text: "Needs water", link: { label: "See all", goto: "plants" } },
        { text: "Today's walks" },
      ],
      host: (sample) => ({ ...sample }),
    },
  },
} as const satisfies PointTable;
