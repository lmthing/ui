import { z } from "zod";
import { text } from "../props";
import { pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Route`'s point (trial parts T6b): `stop` draws the words of one stop (its label and note) beside the route's
 * line; `position` says where the stop is on it. The line, its dots and the stop's item scope stay the
 * component's, so an extension draws only text. It sends nothing.
 */
export const routePoints = {
  component: "Route",
  points: {
    stop: {
      scope: "Route",
      props: z.strictObject({
        item,
        label: text(24),
        meta: text(16).optional(),
        position: z.enum(["start", "middle", "end"]),
      }),
      events: {},
      samples: [
        { item: "r1", label: "Home", meta: "8:00", position: "start" },
        { item: "r2", label: "Riverside park", position: "end" },
      ],
      host: (sample) => {
        const index = Number(String(sample.item).slice(1));
        const length = Math.max(index, 2);
        return {
          stops: Array.from({ length }, (_, at) =>
            at === index - 1
              ? { label: sample.label, ...(sample.meta !== undefined && { meta: sample.meta }) }
              : { label: `Stop ${at + 1}` },
          ),
        };
      },
    },
  },
} as const satisfies PointTable;
