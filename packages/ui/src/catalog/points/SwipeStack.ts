import { z } from "zod";
import { photo, text } from "../props";
import { pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `SwipeStack`'s point (trial parts T6b): `card` draws the face of the front card (its photo, title and note).
 * It sends nothing: the swipe is the stack's own gesture on the card, drawn and sent by the kit's stack, which
 * also keeps the card's item scope and the cards peeking behind.
 */
export const swipeStackPoints = {
  component: "SwipeStack",
  points: {
    card: {
      scope: "SwipeStack",
      props: z.strictObject({ item, title: text(32), photo: photo.optional(), meta: text(24).optional() }),
      events: {},
      samples: [
        { item: "r1", title: "Clover", photo: "lib:dogs", meta: "Loves the river loop" },
        { item: "r1", title: "Pip" },
      ],
      host: (sample) => ({
        cards: [pointFields(sample, ["title", "photo", "meta"]), { title: "Next walker" }],
      }),
    },
  },
} as const satisfies PointTable;
