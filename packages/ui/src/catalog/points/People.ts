import { z } from "zod";
import { photo, screenId, text } from "../props";
import { itemsHost, pointFields, pointItem as item } from "./host";
import type { PointTable } from "./point";

/**
 * `People`'s point (trial parts T6b): `row` draws one person. Its one event is the person's own press, offered
 * when the row opens a record. Only the plain rows draw rows: a stack of faces and a rail of cards never ask, so
 * the point applies only when `style` is not set.
 */
export const peoplePoints = {
  component: "People",
  points: {
    row: {
      scope: "People",
      props: z.strictObject({
        item,
        name: text(24),
        role: text(24).optional(),
        photo: photo.optional(),
        goto: screenId.optional(),
      }),
      events: { press: { part: "root", action: "press", item: true, when: { prop: "goto" } } },
      applies: { prop: "style", values: [], unset: true },
      samples: [
        { item: "r1", name: "Anna", role: "Clover's owner", photo: "lib:anna", goto: "anna" },
        { item: "r2", name: "Ben", role: "Pip's owner" },
      ],
      host: (sample) =>
        itemsHost("members", sample, pointFields(sample, ["name", "role", "photo", "goto"]), (at) => ({
          name: `Person ${at + 1}`,
        })),
    },
  },
} as const satisfies PointTable;
