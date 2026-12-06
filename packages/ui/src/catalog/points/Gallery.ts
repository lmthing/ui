import { z } from "zod";
import { photoOrImage, subjectKinds } from "../images";
import { screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Gallery`'s point (trial parts T6b): `tile` draws one photo with its caption. Its one event is the photo's own
 * press, offered when it opens a screen. A photo the phone cannot show is left out before the point is asked.
 */
export const galleryPoints = {
  component: "Gallery",
  points: {
    tile: {
      scope: "Gallery",
      props: z.strictObject({
        item,
        photo: photoOrImage(subjectKinds),
        caption: text(24).optional(),
        goto: screenId.optional(),
      }),
      events: { press: { part: "root", action: "press", item: true, when: { prop: "goto" } } },
      samples: [
        { item: "r1", photo: "lib:fern", caption: "Fern", goto: "fern" },
        { item: "r2", photo: "lib:basil", caption: "Basil" },
      ],
      host: (sample) =>
        itemsHost(
          "photos",
          sample,
          pointFields(sample, ["photo", "caption", "goto"]),
          (at) => ({ photo: "lib:aloe", caption: `Photo ${at + 1}` }),
          {},
          2,
        ),
    },
  },
} as const satisfies PointTable;
