import { z } from "zod";
import { photo, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `Bubbles`' point (trial parts T6b): `message` draws one message with what is around it (sender, time, status,
 * the message it answers, an attachment, reactions) and whether it runs on from the one before (`grouped`). It
 * sends nothing.
 */
export const bubblesPoints = {
  component: "Bubbles",
  points: {
    message: {
      scope: "Bubbles",
      props: z.strictObject({
        item,
        from: z.enum(["me", "them"]),
        text: text(120),
        sender: text(24).optional(),
        avatar: photo.optional(),
        time: text(16).optional(),
        status: z.enum(["sent", "delivered", "read"]).optional(),
        replyTo: text(80).optional(),
        attachment: z
          .strictObject({
            kind: z.enum(["photo", "voice", "file"]),
            label: text(32).optional(),
            photo: photo.optional(),
          })
          .optional(),
        reactions: z.array(text(12)).min(1).max(4).optional(),
        grouped: z.boolean(),
      }),
      events: {},
      samples: [
        { item: "r1", from: "them", text: "Clover is ready at the gate.", time: "8:02", grouped: false },
        { item: "r2", from: "me", text: "On my way!", status: "read", reactions: ["👍"], grouped: false },
      ],
      host: (sample) =>
        itemsHost(
          "messages",
          sample,
          pointFields(sample, [
            "from",
            "text",
            "sender",
            "avatar",
            "time",
            "status",
            "replyTo",
            "attachment",
            "reactions",
          ]),
          (at) => ({ from: at % 2 ? "me" : "them", text: `Message ${at + 1}` }),
        ),
    },
  },
} as const satisfies PointTable;
